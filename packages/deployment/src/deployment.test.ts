import { DEFAULT_APP_ICON, DEFAULT_APP_NAME, DEFAULT_APP_URL, DEFAULT_CHART_COLORS } from "@workspace/config/constants";
import { beforeEach, describe, expect, it } from "vitest";
import { buildDeployment, getDeployment, getDeploymentFeatures, resetDeploymentCache } from "./deployment";

describe("branding", () => {
	it("falls back to the Elmo defaults when nothing is configured", () => {
		expect(buildDeployment("local", {}).branding).toEqual({
			name: DEFAULT_APP_NAME,
			icon: DEFAULT_APP_ICON,
			url: DEFAULT_APP_URL,
			parentName: undefined,
			parentUrl: undefined,
			chartColors: DEFAULT_CHART_COLORS,
		});
	});

	it("takes its name, icon, URL and parent links from the environment", () => {
		const { branding } = buildDeployment("local", {
			APP_NAME: "Acme",
			APP_ICON: "https://cdn.example.com/acme.png",
			APP_URL: "https://acme.example.com",
			APP_PARENT_NAME: "Acme Group",
			APP_PARENT_URL: "https://group.example.com",
		});
		expect(branding).toMatchObject({
			name: "Acme",
			icon: "https://cdn.example.com/acme.png",
			url: "https://acme.example.com",
			parentName: "Acme Group",
			parentUrl: "https://group.example.com",
		});
	});

	it("splits VITE_CHART_COLORS, falling back to the defaults when it is blank", () => {
		expect(buildDeployment("local", { VITE_CHART_COLORS: "#111, #222 ,#333" }).branding.chartColors).toEqual([
			"#111",
			"#222",
			"#333",
		]);
		expect(buildDeployment("local", { VITE_CHART_COLORS: " , " }).branding.chartColors).toEqual(DEFAULT_CHART_COLORS);
	});
});

describe("getDeployment", () => {
	beforeEach(resetDeploymentCache);

	it("always resolves to local mode, regardless of DEPLOYMENT_MODE", () => {
		expect(getDeployment({ env: { DEPLOYMENT_MODE: "cloud" } }).mode).toBe("local");
		resetDeploymentCache();
		expect(getDeployment({ env: {} }).mode).toBe("local");
	});

	it("caches the first resolution, so later env changes are ignored", () => {
		const first = getDeployment({ env: { APP_NAME: "First" } });
		expect(getDeployment({ env: { APP_NAME: "Second" } })).toBe(first);
		resetDeploymentCache();
		expect(getDeployment({ env: { APP_NAME: "Second" } }).branding.name).toBe("Second");
	});
});

describe("getDeploymentFeatures", () => {
	it("always resolves the local feature set", () => {
		const features = getDeploymentFeatures();
		expect(features.readOnly).toBe(false);
		expect(features.billing).toBe(false);
		expect(features.reportGeneration).toBe(true);
	});
});
