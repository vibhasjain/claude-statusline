import type { StatuslineConfig } from "../../statusline.config";
import type { UsageLimits } from "./usage-limits";

export const colors = {
	GRAY: "\x1b[0;90m",
	LIGHT_GRAY: "\x1b[0;37m",
	YELLOW: "\x1b[0;33m",
	RED: "\x1b[0;31m",
	GREEN: "\x1b[0;32m",
	RESET: "\x1b[0m",
} as const;

export function formatPath(path: string, _mode: "full"): string {
	const home = process.env.HOME || "";
	if (home && path.startsWith(home)) {
		return `~${path.slice(home.length)}`;
	}
	return path;
}

function formatTokens(tokens: number): string {
	if (tokens >= 1000000) {
		const value = Math.round(tokens / 1000000);
		return `${value}${colors.GRAY}m${colors.LIGHT_GRAY}`;
	}
	if (tokens >= 1000) {
		const value = Math.round(tokens / 1000);
		return `${value}${colors.GRAY}k${colors.LIGHT_GRAY}`;
	}
	return tokens.toString();
}

export function formatSession(
	tokens: number,
	percentage: number,
	config: StatuslineConfig["session"],
): string {
	const items: string[] = [];

	if (config.showTokens) {
		items.push(formatTokens(tokens));
	}
	if (config.showPercentage) {
		items.push(`${percentage}${colors.GRAY}%${colors.LIGHT_GRAY}`);
	}

	if (items.length === 0) {
		return "";
	}

	return `${colors.LIGHT_GRAY}${items.join(" ")}`;
}

export interface ContextBreakdown {
	total: number;
	used: number;
	free: number;
	autocompactBuffer: number;
	maxContext: number;
}

function getUsedColor(usedPercent: number): string {
	if (usedPercent >= 70) return colors.RED;
	if (usedPercent >= 50) return colors.YELLOW;
	return colors.GREEN;
}

export function formatContextLine(breakdown: ContextBreakdown): string {
	const usedPercent = Math.round((breakdown.used / breakdown.maxContext) * 100);
	const freePercent = Math.round((breakdown.free / breakdown.maxContext) * 100);
	const bufferPercent = Math.round((breakdown.autocompactBuffer / breakdown.maxContext) * 100);

	const usedColor = getUsedColor(usedPercent);

	const parts = [
		`${colors.GRAY}used:${usedColor}${usedPercent}%${colors.LIGHT_GRAY}`,
		`${colors.GRAY}free:${colors.LIGHT_GRAY}${freePercent}%`,
		`${colors.GRAY}buf:${colors.LIGHT_GRAY}${bufferPercent}%`,
	];

	return parts.join(" ");
}

function formatTimeUntil(date: Date): string {
	const now = new Date();
	const diffMs = date.getTime() - now.getTime();
	if (diffMs <= 0) return "now";

	const minutes = Math.floor(diffMs / 60000);
	const hours = Math.floor(minutes / 60);
	const mins = minutes % 60;

	if (hours > 0) {
		return `${hours}h${mins > 0 ? `${mins}m` : ""}`;
	}
	return `${mins}m`;
}

function getUtilizationColor(utilization: number): string {
	if (utilization >= 80) return colors.RED;
	if (utilization >= 50) return colors.YELLOW;
	return colors.GREEN;
}

export function formatUsageLimits(limits: UsageLimits | null): string {
	if (!limits) return "";

	const parts: string[] = [];

	if (limits.fiveHour) {
		const pct = Math.round(limits.fiveHour.utilization);
		const color = getUtilizationColor(pct);
		let text = `${color}${pct}%${colors.LIGHT_GRAY}`;
		if (limits.fiveHour.resetsAt) {
			text += `${colors.GRAY}(${formatTimeUntil(limits.fiveHour.resetsAt)})${colors.LIGHT_GRAY}`;
		}
		parts.push(`5h:${text}`);
	}

	if (limits.sevenDay) {
		const pct = Math.round(limits.sevenDay.utilization);
		const color = getUtilizationColor(pct);
		parts.push(`7d:${color}${pct}%${colors.LIGHT_GRAY}`);
	}

	return parts.join(" ");
}
