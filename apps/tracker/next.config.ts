import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	output: "standalone",
	basePath: "/aimonitoring",
	poweredByHeader: false,
	reactStrictMode: true,
};

export default nextConfig;
