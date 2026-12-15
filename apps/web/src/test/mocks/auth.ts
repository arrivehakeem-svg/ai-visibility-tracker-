/**
 * Test mock helpers for deployment configuration.
 *
 * This deployment only ever runs in `local` mode, but the deployment policy
 * engine (see lib/auth/__tests__/policies.test.ts) is still generic over
 * FeaturesConfig, so these fixtures exercise feature-flag combinations
 * (read-only, whitelabel-style optimize button, cloud-style billing/self-serve)
 * that `local` itself doesn't exhibit, without reviving the deployment modes
 * those combinations used to come from.
 *
 * Auth checks (admin, org access, etc.) are handled by better-auth and are
 * tested via the auth helpers, not through the Deployment interface.
 */
import type { Deployment, FeaturesConfig } from "@workspace/config/types";
import { FEATURES_BY_MODE } from "@workspace/deployment";

export const LOCAL_FEATURES: FeaturesConfig = FEATURES_BY_MODE.local;

export const DEMO_FEATURES: FeaturesConfig = {
	promotesCloud: true,
	readOnly: true,
	showOptimizeButton: false,
	canCreateBrands: false,
	platformPicksEditable: false,
	canEditOrganizations: false,
	canCreateOrganizations: false,
	selfServeSignup: false,
	billing: false,
	reportGeneration: true,
	teamInvites: false,
};

export const WHITELABEL_FEATURES: FeaturesConfig = {
	promotesCloud: false,
	readOnly: false,
	showOptimizeButton: true,
	canCreateBrands: false,
	platformPicksEditable: false,
	canEditOrganizations: false,
	canCreateOrganizations: false,
	selfServeSignup: false,
	billing: false,
	reportGeneration: true,
	teamInvites: false,
};

export const CLOUD_FEATURES: FeaturesConfig = {
	promotesCloud: false,
	readOnly: false,
	showOptimizeButton: false,
	canCreateBrands: true,
	platformPicksEditable: true,
	canEditOrganizations: true,
	canCreateOrganizations: true,
	selfServeSignup: true,
	billing: true,
	reportGeneration: false,
	teamInvites: true,
};

const FEATURES_BY_TEST_MODE = {
	local: LOCAL_FEATURES,
	demo: DEMO_FEATURES,
	whitelabel: WHITELABEL_FEATURES,
	cloud: CLOUD_FEATURES,
} as const satisfies Record<string, FeaturesConfig>;

export type DeploymentMode = keyof typeof FEATURES_BY_TEST_MODE;

export interface MockDeploymentOptions {
	featureOverrides?: Partial<FeaturesConfig>;
}

export function createMockDeployment(mode: DeploymentMode, options: MockDeploymentOptions = {}): Deployment {
	return {
		mode,
		features: { ...FEATURES_BY_TEST_MODE[mode], ...options.featureOverrides },
		branding: {
			name: "Test App",
			icon: "/icon.svg",
			url: "http://localhost:3000",
			chartColors: ["#3b82f6", "#10b981", "#f59e0b"],
		},
	};
}
