import { createFileRoute, redirect } from "@tanstack/react-router";
import { buttonVariants } from "@workspace/ui/components/button";
import FullPageCard from "@/components/full-page-card";
import { attributionParams } from "@/lib/attribution";
import { getSession } from "@/lib/auth/session";
import { entryRouteForVisitor } from "@/lib/entry-route";
import { m } from "@/paraglide/messages";

export const Route = createFileRoute("/")({
	beforeLoad: async () => {
		throw redirect({ to: "/auth/login" });
	},
});
