/**
 * Billing server functions (cloud mode). The read path powers the billing
 * settings page; the single write path adjusts the extra premium slots add-on
 * quantity. Checkout, plan changes, portal, and cancellation all go through
 * better-auth's Stripe endpoints client-side — no custom payment surface here.
 */
import { createServerFn } from "@tanstack/react-start";
import type { Entitlements } from "@workspace/config/entitlements";
import { isPremiumAddonAvailable, premiumPlanNames } from "@workspace/config/plans";
import { isOrgAdminRole } from "@workspace/config/roles";
import { getDeployment } from "@workspace/deployment";
import { db } from "@workspace/lib/db/db";
import { organization } from "@workspace/lib/db/schema";
import {
	countOrgAssignedPremiumSlots,
	countOrgBrands,
	countOrgEnabledPrompts,
	getOrgBillingState,
} from "@workspace/lib/entitlements";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireAuthSession, requireOrganization } from "@/lib/auth/helpers";

export type BillingState = {
	billingEnabled: boolean;
	organization: { id: string; name: string; role: string };
	entitlements: Entitlements;
	subscription: {
		id: string;
		stripeSubscriptionId: string | null;
		plan: string;
		status: string;
		periodEnd: string | null;
		cancelAtPeriodEnd: boolean;
		billingInterval: string | null;
		seats: number | null;
	} | null;
	hasBillingAccount: boolean;
	premiumAddonQuantity: number;
	premiumAddonAvailable: boolean;
	usage: { brands: number; enabledPrompts: number; premiumAssigned: number };
};

/**
 * Billing is disabled for this internal, single-tenant deployment
 * (`deployment.features.billing` is always false), so this path never
 * actually runs; it exists only so the handler below still type-checks.
 */
function setPremiumAddonQuantity(_args: {
	stripeSubscriptionId: string;
	organizationId: string;
	quantity: number;
}): Promise<number> {
	throw new Error("Billing is not enabled on this deployment");
}

const LIVE_SUBSCRIPTION_STATUSES = new Set(["active", "trialing", "past_due"]);

function liveSubscription<T extends { status: string | null }>(row: T | null): T | null {
	return row && LIVE_SUBSCRIPTION_STATUSES.has(row.status ?? "") ? row : null;
}

export const getBillingStateFn = createServerFn({ method: "GET" })
	.validator(z.object({ organizationId: z.string() }))
	.handler(async ({ data }): Promise<BillingState> => {
		const session = await requireAuthSession();
		const org = await requireOrganization(session.user.id, data.organizationId);
		const deployment = getDeployment();

		const [state, [billingAccount]] = await Promise.all([
			getOrgBillingState(org.id),
			db
				.select({ stripeCustomerId: organization.stripeCustomerId })
				.from(organization)
				.where(eq(organization.id, org.id))
				.limit(1),
		]);
		const subscription = liveSubscription(state.subscription);
		const [brandsUsed, promptsUsed, premiumAssigned] = state.entitlements.unlimited
			? [0, 0, 0]
			: await Promise.all([
					countOrgBrands(org.id),
					countOrgEnabledPrompts(org.id),
					countOrgAssignedPremiumSlots(org.id),
				]);

		return {
			billingEnabled: deployment.features.billing,
			organization: org,
			entitlements: state.entitlements,
			subscription: subscription
				? {
						id: subscription.id,
						stripeSubscriptionId: subscription.stripeSubscriptionId ?? null,
						plan: subscription.plan,
						status: subscription.status ?? "incomplete",
						periodEnd: subscription.periodEnd?.toISOString() ?? null,
						cancelAtPeriodEnd: subscription.cancelAtPeriodEnd ?? false,
						billingInterval: subscription.billingInterval ?? null,
						seats: subscription.seats ?? null,
					}
				: null,
			hasBillingAccount: subscription !== null || Boolean(billingAccount?.stripeCustomerId),
			premiumAddonQuantity: state.settings?.premiumAddonQuantity ?? 0,
			premiumAddonAvailable: isPremiumAddonAvailable(state.entitlements.planKey),
			usage: { brands: brandsUsed, enabledPrompts: promptsUsed, premiumAssigned },
		};
	});

export const setPremiumAddonQuantityFn = createServerFn({ method: "POST" })
	.validator(z.object({ organizationId: z.string(), quantity: z.number().int().min(0).max(1000) }))
	.handler(async ({ data }) => {
		const deployment = getDeployment();
		if (!deployment.features.billing) throw new Error("Billing is not enabled on this deployment");

		const session = await requireAuthSession();
		const org = await requireOrganization(session.user.id, data.organizationId);
		if (!isOrgAdminRole(org.role)) {
			throw new Error("Only organization admins can change billing");
		}

		const state = await getOrgBillingState(org.id);
		if (!isPremiumAddonAvailable(state.entitlements.planKey)) {
			throw new Error(`Extra premium pairings are available on the ${premiumPlanNames()} plans`);
		}
		const subscription = liveSubscription(state.subscription);
		if (!subscription?.stripeSubscriptionId) {
			throw new Error("No active subscription to attach the add-on to");
		}

		// Shrinking the add-on below what's assigned would orphan assignments;
		// the worker would stop running the newest ones. Require unassigning first.
		const included = state.entitlements.premiumPool - (state.settings?.premiumAddonQuantity ?? 0);
		const assigned = await countOrgAssignedPremiumSlots(org.id);
		if (assigned > included + data.quantity) {
			throw new Error(
				`${assigned} premium pairings are in use; unassign ${assigned - included - data.quantity} before reducing the add-on`,
			);
		}

		const quantity = await setPremiumAddonQuantity({
			stripeSubscriptionId: subscription.stripeSubscriptionId,
			organizationId: org.id,
			quantity: data.quantity,
		});
		return { quantity };
	});
