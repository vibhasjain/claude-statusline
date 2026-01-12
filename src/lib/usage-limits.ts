import { $ } from "bun";

export interface UsageLimits {
	fiveHour: { utilization: number; resetsAt: Date | null } | null;
	sevenDay: { utilization: number; resetsAt: Date | null } | null;
}

interface ApiResponse {
	five_hour?: { utilization: number; resets_at: string | null };
	seven_day?: { utilization: number; resets_at: string | null };
}

async function getAccessToken(): Promise<string | null> {
	try {
		const result =
			await $`security find-generic-password -s "Claude Code-credentials" -w`.text();
		const parsed = JSON.parse(result.trim());
		return parsed?.claudeAiOauth?.accessToken ?? null;
	} catch {
		return null;
	}
}

export async function getUsageLimits(): Promise<UsageLimits | null> {
	try {
		const token = await getAccessToken();
		if (!token) return null;

		const response = await fetch("https://api.anthropic.com/api/oauth/usage", {
			method: "GET",
			headers: {
				Authorization: `Bearer ${token}`,
				"Content-Type": "application/json",
				"anthropic-beta": "oauth-2025-04-20",
				"User-Agent": "claude-code-statusline",
			},
		});

		if (!response.ok) return null;

		const data = (await response.json()) as ApiResponse;

		return {
			fiveHour: data.five_hour
				? {
						utilization: data.five_hour.utilization,
						resetsAt: data.five_hour.resets_at
							? new Date(data.five_hour.resets_at)
							: null,
					}
				: null,
			sevenDay: data.seven_day
				? {
						utilization: data.seven_day.utilization,
						resetsAt: data.seven_day.resets_at
							? new Date(data.seven_day.resets_at)
							: null,
					}
				: null,
		};
	} catch {
		return null;
	}
}
