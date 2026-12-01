import type { LengthOption, ModeOption, TimeOption } from "@/lib/settings/schema";

export { LABELS, languageLabel } from "@/lib/languages";

/** Whole wpm, floored (matches results and leaderboard). */
export function formatWpm(wpm: number | null | undefined): string {
    return wpm == null || !Number.isFinite(wpm) ? "—" : String(Math.floor(wpm));
}

export function formatAccuracy(accuracy: number | null | undefined, decimals = 1): string {
    return accuracy == null || !Number.isFinite(accuracy) ? "—" : `${accuracy.toFixed(decimals)}%`;
}

/** Mode string stored with results and used by the API/leaderboard: "15s", "infinite", "short", ... */
export function resultMode({ mode, time, length }: { mode: ModeOption; time: TimeOption; length: LengthOption }): string {
    if (mode === "length") return length;
    return time === "inf" ? "infinite" : `${time}s`;
}

export const RESULT_MODES = ["15s", "30s", "60s", "120s", "infinite", "short", "medium", "long"] as const;

export function formatDate(value: string | Date, options: Intl.DateTimeFormatOptions = {}): string {
    return new Date(value).toLocaleDateString("en-US", { timeZone: "UTC", ...options }).toLowerCase();
}
