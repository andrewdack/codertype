// Pure, dependency-free account stats. Keep imports relative with a .ts
// extension so node tests can import this file directly.
import { LANGUAGES } from "../../lib/languages.ts";
import { MIN_ACCURACY } from "../../lib/results.ts";

export type ResultRow = {
    id: string;
    wpm: number;
    accuracy: number;
    language: string;
    mode: string;
    duration: number;
    created_at: string;
};

export const TIME_PB_MODES = ["15s", "30s", "60s", "120s"] as const;
export const LENGTH_PB_MODES = ["short", "medium", "long"] as const;
export const PB_MODES = [...TIME_PB_MODES, ...LENGTH_PB_MODES] as const;
export type PbMode = typeof PB_MODES[number];

/** Runs under 50% accuracy are saved with 0 wpm and never count towards bests or averages. */
export function isCounted(result: ResultRow): boolean {
    return result.wpm > 0 && result.accuracy >= MIN_ACCURACY;
}

function mean(values: number[]): number | null {
    return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

function max(values: number[]): number | null {
    return values.length ? Math.max(...values) : null;
}

export type Summary = {
    testsCompleted: number;
    timeTypingSeconds: number;
    highestWpm: number | null;
    averageWpm: number | null;
    averageLast10Wpm: number | null;
    highestAccuracy: number | null;
    averageAccuracy: number | null;
};

/** `results` newest first. */
export function summarize(results: ResultRow[]): Summary {
    const counted = results.filter(isCounted);
    return {
        testsCompleted: results.length,
        timeTypingSeconds: results.reduce((sum, result) => sum + (Number.isFinite(result.duration) ? result.duration : 0), 0),
        highestWpm: max(counted.map((result) => result.wpm)),
        averageWpm: mean(counted.map((result) => result.wpm)),
        averageLast10Wpm: mean(counted.slice(0, 10).map((result) => result.wpm)),
        highestAccuracy: max(counted.map((result) => result.accuracy)),
        averageAccuracy: mean(counted.map((result) => result.accuracy)),
    };
}

export type PersonalBest = Pick<ResultRow, "wpm" | "accuracy" | "created_at" | "language">;

/** Best counted run per mode; ties go to higher accuracy, then the earlier run. */
export function personalBests(results: ResultRow[], language: string | null = null): Record<PbMode, PersonalBest | null> {
    const bests = Object.fromEntries(PB_MODES.map((mode) => [mode, null])) as Record<PbMode, PersonalBest | null>;
    for (const result of results) {
        if (!isCounted(result) || (language && result.language !== language)) continue;
        if (!(PB_MODES as readonly string[]).includes(result.mode)) continue;
        const mode = result.mode as PbMode;
        const best = bests[mode];
        const better = !best
            || result.wpm > best.wpm
            || (result.wpm === best.wpm && result.accuracy > best.accuracy)
            || (result.wpm === best.wpm && result.accuracy === best.accuracy && result.created_at < best.created_at);
        if (better) {
            bests[mode] = { wpm: result.wpm, accuracy: result.accuracy, created_at: result.created_at, language: result.language };
        }
    }
    return bests;
}

/** Trailing mean over up to `window` values ending at each index. */
export function rollingAverage(values: number[], window = 10): number[] {
    let sum = 0;
    return values.map((value, index) => {
        sum += value;
        if (index >= window) sum -= values[index - window];
        return sum / Math.min(index + 1, window);
    });
}

export type Filters = { language: string | null; mode: string | null };

export function filterResults(results: ResultRow[], { language, mode }: Filters): ResultRow[] {
    return results.filter((result) => (!language || result.language === language) && (!mode || result.mode === mode));
}

export type ProgressPoint = {
    test: number;
    id: string;
    wpm: number;
    accuracy: number;
    average: number;
    language: string;
    mode: string;
    created_at: string;
};

/** Last `limit` counted runs, oldest first, with a 10-test rolling average. `results` newest first. */
export function progressSeries(results: ResultRow[], filters: Filters, limit = 100): ProgressPoint[] {
    const counted = filterResults(results, filters).filter(isCounted);
    const total = counted.length;
    const recent = counted.slice(0, limit).reverse();
    const averages = rollingAverage(counted.slice(0, limit + 9).reverse().map((result) => result.wpm)).slice(-recent.length);
    return recent.map((result, index) => ({
        test: total - recent.length + index + 1,
        id: result.id,
        wpm: result.wpm,
        accuracy: result.accuracy,
        average: averages[index],
        language: result.language,
        mode: result.mode,
        created_at: result.created_at,
    }));
}

/** Local calendar day as YYYY-MM-DD. */
export function dayKey(value: string | Date): string {
    const date = new Date(value);
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
}

export type ActivityDay = { key: string; date: Date; count: number; future: boolean };

export type Activity = {
    /** Columns of 7 days, sunday first, oldest week first. */
    weeks: ActivityDay[][];
    max: number;
    total: number;
    activeDays: number;
    currentStreak: number;
    longestStreak: number;
};

function addDays(date: Date, days: number): Date {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
}

export function activity(results: ResultRow[], today: Date = new Date(), weekCount = 53): Activity {
    const counts = new Map<string, number>();
    for (const result of results) {
        const key = dayKey(result.created_at);
        counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const todayKey = dayKey(end);
    const start = addDays(end, -end.getDay() - (weekCount - 1) * 7);
    const weeks: ActivityDay[][] = [];
    let total = 0;
    let max = 0;
    let activeDays = 0;
    for (let week = 0; week < weekCount; week++) {
        const days: ActivityDay[] = [];
        for (let weekday = 0; weekday < 7; weekday++) {
            const date = addDays(start, week * 7 + weekday);
            const key = dayKey(date);
            const future = date > end;
            const count = future ? 0 : counts.get(key) ?? 0;
            total += count;
            if (count > 0) activeDays++;
            max = Math.max(max, count);
            days.push({ key, date, count, future });
        }
        weeks.push(days);
    }

    // streaks consider every saved day, not only the visible window
    const days = [...counts.keys()].sort();
    let longestStreak = 0;
    let run = 0;
    let previous: string | null = null;
    for (const key of days) {
        run = previous && dayKey(addDays(parseDay(previous), 1)) === key ? run + 1 : 1;
        longestStreak = Math.max(longestStreak, run);
        previous = key;
    }

    let currentStreak = 0;
    let cursor = counts.has(todayKey) ? end : addDays(end, -1);
    while (counts.has(dayKey(cursor))) {
        currentStreak++;
        cursor = addDays(cursor, -1);
    }

    return { weeks, max, total, activeDays, currentStreak, longestStreak };
}

function parseDay(key: string): Date {
    const [year, month, day] = key.split("-").map(Number);
    return new Date(year, month - 1, day);
}

export type LanguageStats = {
    language: string;
    tests: number;
    averageWpm: number | null;
    bestWpm: number | null;
    averageAccuracy: number | null;
};

/** Per-language totals, most-played first. */
export function languageBreakdown(results: ResultRow[]): LanguageStats[] {
    const groups = new Map<string, ResultRow[]>();
    for (const result of results) {
        groups.set(result.language, [...(groups.get(result.language) ?? []), result]);
    }
    const order = (language: string) => {
        const index = (LANGUAGES as readonly string[]).indexOf(language);
        return index === -1 ? LANGUAGES.length : index;
    };
    return [...groups.entries()]
        .map(([language, rows]) => {
            const counted = rows.filter(isCounted);
            return {
                language,
                tests: rows.length,
                averageWpm: mean(counted.map((row) => row.wpm)),
                bestWpm: max(counted.map((row) => row.wpm)),
                averageAccuracy: mean(counted.map((row) => row.accuracy)),
            };
        })
        .sort((a, b) => b.tests - a.tests || order(a.language) - order(b.language));
}

export type SortKey = "created_at" | "wpm" | "accuracy" | "duration";
export type SortDirection = "asc" | "desc";

export function sortResults(results: ResultRow[], key: SortKey, direction: SortDirection): ResultRow[] {
    const sign = direction === "asc" ? 1 : -1;
    return [...results].sort((a, b) => {
        const primary = key === "created_at" ? a.created_at.localeCompare(b.created_at) : a[key] - b[key];
        return sign * primary || sign * a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id);
    });
}

/** Seconds as h:mm:ss (or m:ss under an hour). */
export function formatDuration(totalSeconds: number): string {
    const seconds = Math.max(0, Math.round(totalSeconds));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const rest = String(seconds % 60).padStart(2, "0");
    return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}
