/**
 * Single-tenant deployment mode for the AI Visibility Tracker (internal Tribun tool).
 * Only the `local` deployment mode is supported; all multi-tenant/cloud/whitelabel
 * modes from the Elmo upstream have been removed.
 */

import { DEFAULT_APP_ICON, DEFAULT_APP_NAME, DEFAULT_APP_URL, DEFAULT_CHART_COLORS } from "@workspace/config/constants";
import { getEnv } from "@workspace/config/env";
import type { BrandingConfig, Deployment, DeploymentMode, FeaturesConfig } from "@workspace/config/types";

type Env = Record<string, string | undefined>;

export const FEATURES_BY_MODE: Record<"local", FeaturesConfig> = {
	local: {
		promotesCloud: false,
		readOnly: false,
		showOptimizeButton: false,
		canCreateBrands: true,
		platformPicksEditable: true,
		canEditOrganizations: true,
		canCreateOrganizations: false,
		selfServeSignup: false,
		billing: false,
		reportGeneration: true,
		teamInvites: false,
	},
};

function parseChartColors(raw: string | undefined): string[] | undefined {
	if (!raw) return undefined;
	const colors = raw
		.split(",")
		.map((c) => c.trim())
		.filter(Boolean);
	return colors.length > 0 ? colors : undefined;
}

function brandingFor(mode: DeploymentMode, env: Env): BrandingConfig {
	return {
		name: getEnv("APP_NAME", DEFAULT_APP_NAME, env),
		icon: getEnv("APP_ICON", DEFAULT_APP_ICON, env),
		url: getEnv("APP_URL", DEFAULT_APP_URL, env),
		parentName: env.APP_PARENT_NAME,
		parentUrl: env.APP_PARENT_URL,
		chartColors: parseChartColors(env.VITE_CHART_COLORS) ?? DEFAULT_CHART_COLORS,
	};
}

export function buildDeployment(requestedMode: DeploymentMode, env: Env): Deployment {
	const mode = "local";
	return {
		mode,
		features: FEATURES_BY_MODE.local,
		branding: brandingFor(mode, env),
	};
}

let cached: Deployment | null = null;

export interface GetDeploymentOptions {
	env?: Env;
}

export function getDeployment(options?: GetDeploymentOptions): Deployment {
	if (cached) return cached;

	const env = options?.env ?? process.env;
	cached = buildDeployment("local", env);
	return cached;
}

/**
 * Features only, skipping branding so callers without a UI (the worker) don't
 * need the branding env vars.
 */
export function getDeploymentFeatures(options?: GetDeploymentOptions): FeaturesConfig {
	return FEATURES_BY_MODE.local;
}

export function resetDeploymentCache(): void {
	cached = null;
}
