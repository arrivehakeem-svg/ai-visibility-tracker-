import { describe, expect, it } from "vitest";
import { GET } from "./route";

describe("GET /api/health", () => {
	it("503 dengan status unconfigured bila DATABASE_URL kosong (tidak pura-pura sehat)", async () => {
		const prev = process.env.DATABASE_URL;
		delete process.env.DATABASE_URL;
		try {
			const res = await GET();
			expect(res.status).toBe(503);
			const body = await res.json();
			expect(body.status).toBe("unconfigured");
			expect(body.database).toBe("unconfigured");
			expect(body).not.toHaveProperty("error");
		} finally {
			if (prev === undefined) delete process.env.DATABASE_URL;
			else process.env.DATABASE_URL = prev;
		}
	});
});
