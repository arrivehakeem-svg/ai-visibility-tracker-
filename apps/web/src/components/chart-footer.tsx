import { Button } from "@workspace/ui/components/button";
import { CardFooter } from "@workspace/ui/components/card";
import { Separator } from "@workspace/ui/components/separator";
import { Download } from "lucide-react";
import { useCallback } from "react";
import { isLookbackPeriod, type LookbackPeriod } from "@/lib/lookback";
import { browserTimezone } from "@/lib/viewer-timezone";
import { m } from "@/paraglide/messages";
import { getPromptWebQueryFn } from "@/server/prompts";
import { HistoryButton } from "./history-button";

interface ChartFooterProps {
	children: React.ReactNode;
	className?: string;
}

function ChartFooter({ children, className = "" }: ChartFooterProps) {
	return (
		<>
			<Separator className="py-0 my-0" />
			<CardFooter className={`flex justify-between items-center px-3 pt-3 pb-0 ${className}`}>{children}</CardFooter>
		</>
	);
}

function DownloadButton({ onDownload, isDownloading }: { onDownload: () => void; isDownloading: boolean }) {
	return (
		<Button
			onClick={onDownload}
			disabled={isDownloading}
			size="sm"
			variant="secondary"
			className="text-xs cursor-pointer h-6 flex items-center px-2"
			title={m.download_chart_as_png()}
		>
			<Download className="size-3 mr-0.5" />
			<span className="text-xs font-normal">{isDownloading ? m.exporting() : m.export_png()}</span>
		</Button>
	);
}

export function ChartDownloadFooter({ onDownload, isDownloading }: { onDownload: () => void; isDownloading: boolean }) {
	return (
		<div className="print:hidden">
			<ChartFooter>
				<DownloadButton onDownload={onDownload} isDownloading={isDownloading} />
			</ChartFooter>
		</div>
	);
}

interface ChartActionsFooterProps {
	promptId?: string;
	promptName?: string;
	brandId?: string;

	onDownload?: () => void;
	isDownloading?: boolean;

	selectedModel?: string;
	availableModels: string[];
	lookback?: LookbackPeriod;
}

export function ChartActionsFooter({
	promptId,
	promptName,
	brandId,
	onDownload,
	isDownloading = false,
	selectedModel = "all",
	availableModels,
	lookback = "1m",
}: ChartActionsFooterProps) {
	const isSinglePrompt = Boolean(promptId && brandId);

	const fetchWebQuery = useCallback(
		async (pId: string, lb: string, model?: string) => {
			if (!brandId) throw new Error("No brand ID");
			return getPromptWebQueryFn({
				data: {
					brandId,
					promptId: pId,
					lookback: isLookbackPeriod(lb) ? lb : undefined,
					model,
					timezone: browserTimezone(),
				},
			});
		},
		[brandId],
	);

	if (!isSinglePrompt) {
		return null;
	}

	return (
		<ChartFooter>
			<div className="flex flex-wrap items-center justify-between gap-2 w-full">
				<div className="flex flex-wrap items-center gap-2">
					<HistoryButton promptId={promptId} />
					{onDownload && <DownloadButton onDownload={onDownload} isDownloading={isDownloading} />}
				</div>
			</div>
		</ChartFooter>
	);
}
