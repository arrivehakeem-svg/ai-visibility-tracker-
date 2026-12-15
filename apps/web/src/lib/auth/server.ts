/**
 * Auth instance for the web app.
 *
 * Created once at module scope using the shared factory from @workspace/lib,
 * with deployment-specific options injected based on DEPLOYMENT_MODE.
 *
 * This is the single source of truth for the server-side auth object.
 * All server functions, middleware, and route handlers import from here.
 */
import { type CreateAuthOptions, createAuth } from "@workspace/lib/auth/server";
import { countUsers, joinLocalOrg, localOrgExists, provisionLocalOrg } from "@workspace/lib/db/provisioning";

/** Only Tribun Google/email accounts may sign up; everyone else is rejected
 *  at account creation, regardless of path (Google OAuth or credentials). */
const ALLOWED_EMAIL_DOMAIN = "@tribunnews.com";

function googleSocialProvider(): CreateAuthOptions["socialProviders"] {
	const clientId = process.env.GOOGLE_CLIENT_ID;
	const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
	if (!clientId || !clientSecret) return undefined;
	return { google: { clientId, clientSecret } };
}

/**
 * Local mode hooks: this instance belongs to one organization (`tribun`), open
 * only to @tribunnews.com accounts. The `before` hook enforces the domain
 * restriction on every signup path (Google OAuth or credentials — the hooks
 * fire the same for a direct POST /api/auth/sign-up/email call as for our
 * UI). The `after` hook makes the first such user the org's admin and every
 * later one a regular member of the same org.
 */
function getLocalAuthOptions(): CreateAuthOptions {
	return {
		socialProviders: googleSocialProvider(),
		databaseHooks: {
			user: {
				create: {
					before: async (user) => {
						if (!user.email.toLowerCase().endsWith(ALLOWED_EMAIL_DOMAIN)) {
							throw new Error(`Only ${ALLOWED_EMAIL_DOMAIN} accounts may sign up on this instance.`);
						}
					},
					after: async (user) => {
						if (await localOrgExists()) {
							await joinLocalOrg({ userId: user.id });
						} else {
							await provisionLocalOrg({ userId: user.id });
						}
					},
				},
			},
		},
	};
}

export const auth = createAuth(getLocalAuthOptions());

// The runtime's unhandled-rejection log drops the error's `cause`.
auth.$context.catch((error: unknown) => {
	console.error("[auth] init failed:", error);
	throw error;
});
