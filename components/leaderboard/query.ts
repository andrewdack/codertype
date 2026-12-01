// Pure leaderboard helpers. Relative .ts imports (no "@/", no React) so
// `node --test` can load this file.
import { isLanguage, type Language } from "../../lib/languages.ts";

export const TIMEFRAMES = ["all", "daily", "weekly"] as const;
export type Timeframe = typeof TIMEFRAMES[number];

export const BOARD_MODES = ["15s", "30s", "60s", "120s", "infinite", "short", "medium", "long"] as const;
export type BoardMode = typeof BOARD_MODES[number];

export const PAGE_SIZE = 50;
const MAX_PAGE = 10000;

export const TIMEFRAME_LABELS: Record<Timeframe, string> = {
    all: "all-time",
    daily: "daily",
    weekly: "weekly",
};

export type BoardQuery = {
    timeframe: Timeframe;
    language: Language | null;
    mode: BoardMode | null;
    page: number;
};

export const DEFAULT_QUERY: BoardQuery = { timeframe: "all", language: null, mode: null, page: 1 };

type ParamsLike = { get(name: string): string | null };

function isTimeframe(value: unknown): value is Timeframe {
    return (TIMEFRAMES as readonly unknown[]).includes(value);
}

export function isBoardMode(value: unknown): value is BoardMode {
    return (BOARD_MODES as readonly unknown[]).includes(value);
}

/** Reads ?timeframe=&language=&mode=&page= and drops anything invalid. */
export function parseBoardQuery(params: ParamsLike): BoardQuery {
    const timeframe = params.get("timeframe");
    const language = params.get("language");
    const mode = params.get("mode");
    const page = Number(params.get("page"));
    return {
        timeframe: isTimeframe(timeframe) ? timeframe : "all",
        language: isLanguage(language) ? language : null,
        mode: isBoardMode(mode) ? mode : null,
        page: Number.isInteger(page) && page >= 1 ? Math.min(page, MAX_PAGE) : 1,
    };
}

/** Shareable search string; defaults are omitted so the plain url is all-time page 1. */
export function serializeBoardQuery(query: BoardQuery): string {
    const params = new URLSearchParams();
    if (query.timeframe !== "all") params.set("timeframe", query.timeframe);
    if (query.language) params.set("language", query.language);
    if (query.mode) params.set("mode", query.mode);
    if (query.page > 1) params.set("page", String(query.page));
    return params.toString();
}

/** Filter-only params for the rank endpoint (no page). */
export function filterParams(query: BoardQuery): string {
    return serializeBoardQuery({ ...query, page: 1 });
}

export function pageOfRank(rank: number, pageSize = PAGE_SIZE): number {
    return Math.max(1, Math.ceil(rank / pageSize));
}

export function pageCount(total: number | null, pageSize = PAGE_SIZE): number | null {
    return total == null ? null : Math.max(1, Math.ceil(total / pageSize));
}

/** When the daily (00:00 utc) or weekly (monday 00:00 utc) board resets next. */
export function nextReset(timeframe: Timeframe, now: Date): Date | null {
    if (timeframe === "all") return null;
    const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
    if (timeframe === "weekly") {
        const daysToMonday = (8 - next.getUTCDay()) % 7;
        next.setUTCDate(next.getUTCDate() + daysToMonday);
    }
    return next;
}

/** "4h 12m", "3d 2h", "45s". */
export function formatCountdown(ms: number): string {
    const seconds = Math.max(0, Math.floor(ms / 1000));
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    if (minutes > 0) return `${minutes}m`;
    return `${seconds}s`;
}

/** "just now", "5m ago", "3h ago", "2d ago", "4mo ago", "1y ago". */
export function formatRelative(value: string | Date, now: Date): string {
    const seconds = Math.floor((now.getTime() - new Date(value).getTime()) / 1000);
    if (!Number.isFinite(seconds)) return "—";
    if (seconds < 60) return "just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}d ago`;
    if (days < 365) return `${Math.floor(days / 30)}mo ago`;
    return `${Math.floor(days / 365)}y ago`;
}
