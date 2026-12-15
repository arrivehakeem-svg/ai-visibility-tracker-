/** @type {import('next').NextConfig} */
const nextConfig = {
	output: "standalone",
	// Wajib: produksi di sub-path https://firmgraph.com/aimonitoring (Tech Spec §0.1).
	basePath: "/aimonitoring",
	poweredByHeader: false,
	reactStrictMode: true,
};

export default nextConfig;
