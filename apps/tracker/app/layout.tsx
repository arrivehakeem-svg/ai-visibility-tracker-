import type { ReactNode } from "react";

export const metadata = { title: "AI Visibility Tracker" };

export default function RootLayout({ children }: { children: ReactNode }) {
	return (
		<html lang="id">
			<body style={{ fontFamily: "system-ui, sans-serif", margin: "2rem" }}>{children}</body>
		</html>
	);
}
