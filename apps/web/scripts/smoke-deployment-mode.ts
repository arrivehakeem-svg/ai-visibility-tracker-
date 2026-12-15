/**
 * Boot smoke test for the (single) `local` deployment mode.
 *
 * Proves the boot path resolves:
 *   1. env validation     — the canonical minimal env satisfies the registry
 *   2. factory resolution — getDeployment() returns the `local` mode
 *   3. auth initialization — createAuth() constructs with local's options
 *
 * Runs the real shared-package boot path via tsx — no build, no live DB.
 * createAuth() returns as soon as the instance is constructed, so a dummy
 * DATABASE_URL is enough for what this checks.
 *
 * Usage (from repo root):
 *   pnpm -C apps/web exec tsx scripts/smoke-deployment-mode.ts
 */

import { getEnvValidationState } from "@workspace/config/env";
import { getDeployment, resetDeploymentCache } from "@workspace/deployment";

const MODE = "local" as const;

/** Dummies — nothing here connects to a real service. */
const ENV: Record<string, string> = {
	DATABASE_URL: "postgres://smoke:smoke@127.0.0.1:5432/smoke",
	BETTER_AUTH_SECRET: "smoke-test-better-auth-secret-0000000000",
	SCRAPE_TARGETS: "chatgpt:olostep:online",
	OLOSTEP_API_KEY: "smoke-olostep-key",
	OPENAI_API_KEY: "smoke-openai-key",
	DEPLOYMENT_MODE: "local",
	APP_URL: "http://localhost:3000",
	ELMO_ENCRYPTION_KEY: Buffer.alloc(32, 1).toString("base64"),
};

function applyEnv(): void {
	for (const [key, value] of Object.entries(ENV)) process.env[key] = value;
}

function checkEnv(): string[] {
	const validation = getEnvValidationState(ENV);
	if (!validation.isValid) {
		return [`env invalid — missing: ${validation.missing.map((m) => m.id).join(", ")}`];
	}
	if (validation.mode !== MODE) {
		return [`env validated as mode "${validation.mode}", expected "${MODE}"`];
	}
	return [];
}

function checkDeploymentFactory(): string[] {
	const failures: string[] = [];
	try {
		resetDeploymentCache();
		const deployment = getDeployment({ env: ENV });
		if (deployment.mode !== MODE) {
			failures.push(`factory resolved mode "${deployment.mode}", expected "${MODE}"`);
		}
		if (!deployment.features || !deployment.branding) {
			failures.push("factory returned an incomplete deployment (missing features/branding)");
		}
	} catch (error) {
		failures.push(`factory threw: ${(error as Error).message}`);
	}
	return failures;
}

async function checkAuthInit(): Promise<string[]> {
	try {
		// Imported only now so DATABASE_URL is already set when db.ts runs.
		const { createAuth } = await import("@workspace/lib/auth/server");
		const auth = createAuth();
		// Initialization rejects against the dummy DATABASE_URL; left alone that is
		// an unhandled rejection and takes the runner down mid-sweep.
		auth.$context.catch(() => {});
		if (typeof auth.handler !== "function" || typeof auth.api !== "object") {
			return ["auth initialized without a handler/api"];
		}
		return [];
	} catch (error) {
		return [`auth init threw: ${(error as Error).message}`];
	}
}

async function main(): Promise<void> {
	applyEnv();
	const failures = [...checkEnv(), ...checkDeploymentFactory(), ...(await checkAuthInit())];

	if (failures.length === 0) {
		console.log(`✓ ${MODE}: env valid, factory resolved, auth initialized`);
		return;
	}
	console.error(`✗ ${MODE}:`);
	for (const failure of failures) console.error(`    - ${failure}`);
	console.error("\nBoot smoke FAILED.");
	process.exit(1);
}

main().catch((error) => {
	console.error("Smoke runner crashed:", error);
	process.exit(1);
});
