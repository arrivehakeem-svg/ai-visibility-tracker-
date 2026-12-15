import { NextResponse } from "next/server";

/** Correlation ID per request API (F0-07): respons selalu membawa
 *  header x-correlation-id agar log produksi bisa ditelusur. */
export function middleware() {
	const res = NextResponse.next();
	res.headers.set("x-correlation-id", crypto.randomUUID());
	return res;
}

export const config = { matcher: ["/api/:path*"] };
