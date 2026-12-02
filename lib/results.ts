// Pure result helpers. Keep imports relative with a .ts extension (no "@/",
// no React) so `node --test` can load this file.
import { calculateRawWPM } from "../utils/stats.ts";

export const TIME_MODES = ["15s", "30s", "60s", "120s"] as const;
export const LENGTH_MODES = ["short", "medium", "long"] as const;
/** Every mode string a saved result can have. */
export const RESULT_MODES = [...TIME_MODES, "infinite", ...LENGTH_MODES] as const;

export type ResultSample = { timeMs: number; totalTyped: number };

/** Typed characters per second-long sample, as raw wpm. */
export function perSecondRawWpm(samples: readonly ResultSample[]): number[] {
    const speeds: number[] = [];
    let previous: ResultSample = { timeMs: 0, totalTyped: 0 };
    for (const sample of samples) {
        const milliseconds = sample.timeMs - previous.timeMs;
        if (milliseconds > 0) speeds.push(calculateRawWPM(sample.totalTyped - previous.totalTyped, milliseconds));
        previous = sample;
    }
    return speeds;
}

/**
 * Consistency in 0–100: the coefficient of variation of per-second raw wpm,
 * mapped through tanh (as monkeytype does). Null when there is too little data.
 */
export function consistency(samples: readonly ResultSample[]): number | null {
    const speeds = perSecondRawWpm(samples);
    if (speeds.length < 2) return null;
    const mean = speeds.reduce((sum, value) => sum + value, 0) / speeds.length;
    if (mean <= 0) return 0;
    const variance = speeds.reduce((sum, value) => sum + (value - mean) ** 2, 0) / speeds.length;
    const cv = Math.sqrt(variance) / mean;
    return Math.max(0, 100 * (1 - Math.tanh(cv + cv ** 3 / 3 + cv ** 5 / 5)));
}

/** Seconds without a single keystroke, and their share of the run. */
export function afk(samples: readonly ResultSample[]): { seconds: number; percent: number } {
    let seconds = 0;
    let previousTyped = 0;
    for (const sample of samples) {
        if (sample.totalTyped === previousTyped) seconds++;
        previousTyped = sample.totalTyped;
    }
    return { seconds, percent: samples.length ? (seconds / samples.length) * 100 : 0 };
}

export type CharacterBreakdown = { correct: number; incorrect: number; uncorrected: number };

/** Keystrokes split into correct and incorrect, plus mistakes still left in the typed text. */
export function characterBreakdown(code: string, typed: string, totalTyped: number, totalErrors: number): CharacterBreakdown {
    let uncorrected = 0;
    for (let i = 0; i < typed.length; i++) if (typed[i] !== code[i]) uncorrected++;
    return { correct: Math.max(0, totalTyped - totalErrors), incorrect: totalErrors, uncorrected };
}

// SQL can't import this: keep `accuracy between 50 and 100` in the leaderboard migrations in sync.
export const MIN_ACCURACY = 50;
export const MAX_AFK_PERCENT = 50;
export const MIN_DURATION_MS = 1000;

export type InvalidReason = "too short" | "accuracy" | "afk";

/** Why a run can't be saved or ranked (matches the leaderboard's filters), or null. */
export function invalidReason({ accuracy, durationMs, totalTyped, afkPercent }: {
    accuracy: number;
    durationMs: number;
    totalTyped: number;
    afkPercent: number;
}): InvalidReason | null {
    if (totalTyped === 0 || durationMs < MIN_DURATION_MS) return "too short";
    if (accuracy < MIN_ACCURACY) return "accuracy";
    if (afkPercent >= MAX_AFK_PERCENT) return "afk";
    return null;
}

export const INVALID_LABELS: Record<InvalidReason, string> = {
    "too short": "too short",
    accuracy: `accuracy under ${MIN_ACCURACY}%`,
    afk: "afk detected",
};

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export const LOCAL_BESTS_KEY = "codertype:personal-bests";

type LocalBest = { wpm: number; accuracy: number; runId: string; previousWpm: number | null };

function readBests(storage: StorageLike): Record<string, LocalBest> {
    try {
        const parsed: unknown = JSON.parse(storage.getItem(LOCAL_BESTS_KEY) ?? "{}");
        return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)
            ? parsed as Record<string, LocalBest>
            : {};
    } catch {
        return {};
    }
}

/**
 * Records a guest result as the local best for language + mode when it beats it.
 * Returns the best before this run. Calling it again with the same runId is a no-op.
 */
export function recordLocalBest(
    storage: StorageLike,
    { language, mode, wpm, accuracy, runId }: { language: string; mode: string; wpm: number; accuracy: number; runId: string },
): { previousWpm: number | null } {
    const bests = readBests(storage);
    const key = `${language}:${mode}`;
    const current = bests[key];
    if (current?.runId === runId) return { previousWpm: current.previousWpm };
    const previousWpm = typeof current?.wpm === "number" ? current.wpm : null;
    if (previousWpm === null || wpm > previousWpm) {
        bests[key] = { wpm, accuracy, runId, previousWpm };
        try {
            storage.setItem(LOCAL_BESTS_KEY, JSON.stringify(bests));
        } catch {
            // storage full or disabled; the badge still shows for this run
        }
    }
    return { previousWpm };
}

export function isNewBest(wpm: number, previousWpm: number | null): boolean {
    return previousWpm !== null && wpm > previousWpm;
}

export const PENDING_RESULT_KEY = "codertype:pending-result";
export const PENDING_RESULT_MAX_AGE_MS = 60 * 60 * 1000;

export type ResultPayload = {
    wpm: number;
    accuracy: number;
    language: string;
    mode: string;
    duration: number;
    run_id: string;
};

/** Keeps a guest result so it can be saved after sign-in. */
export function storePendingResult(storage: StorageLike, payload: ResultPayload, now: number) {
    try {
        storage.setItem(PENDING_RESULT_KEY, JSON.stringify({ payload, savedAt: now }));
    } catch {
        // ignore: the result just won't be kept
    }
}

/** The stored guest result if it is recent and well-formed, otherwise null. */
export function readPendingResult(storage: StorageLike, now: number): ResultPayload | null {
    try {
        const parsed = JSON.parse(storage.getItem(PENDING_RESULT_KEY) ?? "null");
        const payload = parsed?.payload;
        if (typeof parsed?.savedAt !== "number" || now - parsed.savedAt > PENDING_RESULT_MAX_AGE_MS) return null;
        const valid = payload
            && ["wpm", "accuracy", "duration"].every((key) => typeof payload[key] === "number" && Number.isFinite(payload[key]))
            && ["language", "mode", "run_id"].every((key) => typeof payload[key] === "string");
        return valid ? payload as ResultPayload : null;
    } catch {
        return null;
    }
}

export function clearPendingResult(storage: StorageLike) {
    try {
        storage.removeItem(PENDING_RESULT_KEY);
    } catch {
        // ignore
    }
}

/** Plain-text summary for the copy-result action. */
export function shareText({ wpm, accuracy, rawWpm, consistency: consistencyValue, language, mode, url }: {
    wpm: number;
    accuracy: number;
    rawWpm: number;
    consistency: number | null;
    language: string;
    mode: string;
    url?: string;
}): string {
    const stats = [
        `${Math.floor(wpm)} wpm`,
        `${accuracy.toFixed(1)}% acc`,
        `${Math.floor(rawWpm)} raw`,
        consistencyValue === null ? null : `${Math.round(consistencyValue)}% consistency`,
    ].filter(Boolean).join(" · ");
    return [`codertype · ${language} · ${mode}`, stats, url].filter(Boolean).join("\n");
}

/** "1:05:09" / "4:12" style clock for session time. */
export function formatClock(totalSeconds: number): string {
    const seconds = Math.max(0, Math.floor(totalSeconds));
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = String(seconds % 60).padStart(2, "0");
    return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}
