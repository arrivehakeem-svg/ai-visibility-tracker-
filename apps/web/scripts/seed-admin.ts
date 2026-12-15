/**
 * Creates the first admin user for this deployment (single org: `tribun`).
 *
 * Idempotent: if any user already exists, this is a no-op — rerunning it
 * against an already-seeded database (e.g. in CI or a redeployed instance)
 * does not fail or create a second account.
 *
 * Required env: ADMIN_EMAIL (must end in @tribunnews.com), ADMIN_PASSWORD.
 * Optional: ADMIN_NAME (defaults to "Admin").
 *
 * Usage: pnpm -C apps/web exec tsx scripts/seed-admin.ts
 */
import { countUsers } from "@workspace/lib/db/provisioning";
import { auth } from "../src/lib/auth/server";

async function main() {
	if ((await countUsers()) > 0) {
		console.log("Skipped: this instance already has at least one user.");
		return;
	}

	const email = process.env.ADMIN_EMAIL;
	const password = process.env.ADMIN_PASSWORD;
	const name = process.env.ADMIN_NAME ?? "Admin";

	if (!email || !password) {
		throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD to seed the first admin user.");
	}

	await auth.api.signUpEmail({ body: { email, password, name } });
	console.log(`Created admin user ${email} and provisioned the "tribun" organization.`);
}

main()
	.then(() => process.exit(0))
	.catch((error) => {
		console.error(error);
		process.exit(1);
	});
