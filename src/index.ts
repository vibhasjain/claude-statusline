#!/usr/bin/env bun

import { defaultConfig } from "../statusline.config";
import { getContextData } from "./lib/context";
import { colors, formatPath, formatUsageLimits, formatContextLine } from "./lib/formatters";
import type { HookInput } from "./lib/types";
import { getUsageLimits } from "./lib/usage-limits";

async function main() {
	try {
		const input: HookInput = await Bun.stdin.json();

		const dirPath = formatPath(
			input.workspace.current_dir,
			defaultConfig.pathDisplayMode,
		);

		const [contextData, usageLimits] = await Promise.all([
			getContextData({
				transcriptPath: input.transcript_path,
				maxContextTokens: defaultConfig.context.maxContextTokens,
			}),
			getUsageLimits(),
		]);

		const usageInfo = formatUsageLimits(usageLimits);
		const contextInfo = formatContextLine(contextData.breakdown);

		const sep = ` ${colors.GRAY}│${colors.LIGHT_GRAY} `;

		// Line 1: Usage limits
		console.log(`${colors.LIGHT_GRAY}${usageInfo}${colors.RESET}`);
		// Line 2: Context left
		console.log(`${colors.LIGHT_GRAY}${contextInfo}${colors.RESET}`);
	} catch (error) {
		const errorMessage = error instanceof Error ? error.message : String(error);
		console.log(
			`${colors.RED}Error:${colors.LIGHT_GRAY} ${errorMessage}${colors.RESET}`,
		);
	}
}

main();
