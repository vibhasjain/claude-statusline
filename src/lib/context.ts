import { existsSync } from "node:fs";
import type { ContextBreakdown } from "./formatters";

interface TokenUsage {
	input_tokens: number;
	cache_creation_input_tokens?: number;
	cache_read_input_tokens?: number;
}

interface TranscriptLine {
	message?: { usage?: TokenUsage };
	timestamp?: string;
	isSidechain?: boolean;
	isApiErrorMessage?: boolean;
}

export interface ContextResult {
	tokens: number;
	percentage: number;
	breakdown: ContextBreakdown;
}

async function getContextLength(transcriptPath: string): Promise<number> {
	try {
		const content = await Bun.file(transcriptPath).text();
		const lines = content.trim().split("\n");

		if (lines.length === 0) return 0;

		// Process lines from end to find the most recent valid entry
		// This is more efficient than iterating all and comparing timestamps
		for (let i = lines.length - 1; i >= 0; i--) {
			try {
				const data = JSON.parse(lines[i]) as TranscriptLine;

				// Skip sidechains (agent calls) and error messages
				if (data.isSidechain === true) continue;
				if (data.isApiErrorMessage === true) continue;

				// Must have usage data
				if (!data.message?.usage) continue;

				const usage = data.message.usage;
				return (
					(usage.input_tokens || 0) +
					(usage.cache_read_input_tokens ?? 0) +
					(usage.cache_creation_input_tokens ?? 0)
				);
			} catch {
				// Skip malformed lines
				continue;
			}
		}

		return 0;
	} catch {
		return 0;
	}
}

interface ContextDataParams {
	transcriptPath: string;
	maxContextTokens: number;
}

const AUTOCOMPACT_BUFFER_PERCENT = 0.225; // 22.5%

export async function getContextData({
	transcriptPath,
	maxContextTokens,
}: ContextDataParams): Promise<ContextResult> {
	const autocompactBuffer = Math.round(maxContextTokens * AUTOCOMPACT_BUFFER_PERCENT);

	const emptyBreakdown: ContextBreakdown = {
		total: 0,
		used: 0,
		free: maxContextTokens,
		autocompactBuffer,
		maxContext: maxContextTokens,
	};

	if (!transcriptPath || !existsSync(transcriptPath)) {
		return { tokens: 0, percentage: 0, breakdown: emptyBreakdown };
	}

	const tokens = await getContextLength(transcriptPath);
	const percentage = Math.min(100, Math.round((tokens / maxContextTokens) * 100));
	const free = Math.max(0, maxContextTokens - tokens);

	const breakdown: ContextBreakdown = {
		total: tokens,
		used: tokens,
		free,
		autocompactBuffer,
		maxContext: maxContextTokens,
	};

	return { tokens, percentage, breakdown };
}
