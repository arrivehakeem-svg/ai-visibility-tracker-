import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements } from "better-auth/plugins/admin/access";
import {
	memberAc,
	defaultStatements as organizationStatements,
	ownerAc,
} from "better-auth/plugins/organization/access";

export const statement = {
	...defaultStatements,
	/** A `roles` option replaces the organization plugin's built-in roles rather
	 * than extending them, so leaving these out makes its own endpoints deny
	 * every role. */
	...organizationStatements,
	brand: ["read", "create", "update", "delete"],
	report: ["generate"],
	/** Read by the api-key plugin before it mints a key for an organization. */
	apiKey: ["create", "read", "update", "delete"],
} as const;

export const ac = createAccessControl(statement);

export const adminRole = ac.newRole({
	brand: ["read", "create", "update", "delete"],
	report: ["generate"],
	...adminAc.statements,
});

export const userRole = ac.newRole({
	brand: ["read"],
});

// Each starts from better-auth's role of the same name because these replace
// those wholesale.

export const ownerRole = ac.newRole({
	...ownerAc.statements,
	brand: ["read", "create", "update", "delete"],
	report: ["generate"],
	apiKey: ["create", "read", "update", "delete"],
});

export const memberRole = ac.newRole({
	...memberAc.statements,
	brand: ["read", "create", "update", "delete"],
	report: ["generate"],
	apiKey: ["read"],
});

/** Read-only organization role (keputusan Fase 0):
 *  boleh melihat brand/laporan, tidak boleh menulis, me-generate report,
 *  atau memegang apiKey. Dibangun dari pernyataan member bawaan plugin
 *  (yang memang kosong selain `ac: read`) agar endpoint organisasi tetap
 *  berperilaku seperti member yang tidak bisa mengubah apa pun.
 *  UI untuk mengundang/menetapkan role ini adalah pekerjaan Fase 1. */
export const viewerRole = ac.newRole({
	...memberAc.statements,
	brand: ["read"],
});
