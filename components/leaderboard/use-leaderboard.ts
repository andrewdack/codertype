"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase/client";
import type { Language } from "@/lib/languages";
import { filterParams, PAGE_SIZE, type BoardMode, type BoardQuery, type Timeframe } from "./query";

export type RankedEntry = {
    rank: number;
    username: string;
    wpm: number;
    accuracy: number;
    language: Language;
    mode: BoardMode;
    created_at: string | null;
};

export type BoardPage = {
    entries: RankedEntry[];
    page: number;
    page_size: number;
    total: number | null;
    timeframe: Timeframe;
    timeframes: Timeframe[];
};

export type MyRank = {
    entry: RankedEntry | null;
    total: number | null;
    timeframes: Timeframe[];
};

export type Loadable<T> = { status: "loading" } | { status: "error" } | { status: "ready"; data: T };

/** Keyed fetch: results for an old key are ignored, so stale responses never flash. */
function useJson<T>(url: string | null, attempt: number, token?: string): Loadable<T> {
    const key = url && `${attempt}:${token ?? ""}:${url}`;
    const [response, setResponse] = useState<{ key: string; data?: T }>();

    useEffect(() => {
        if (!url || !key) return;
        const controller = new AbortController();
        async function load(requestUrl: string, requestKey: string) {
            try {
                const result = await fetch(requestUrl, {
                    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
                    signal: controller.signal,
                });
                if (!result.ok) throw new Error("Leaderboard request failed");
                const data = (await result.json()) as T;
                if (!controller.signal.aborted) setResponse({ key: requestKey, data });
            } catch {
                if (!controller.signal.aborted) setResponse({ key: requestKey });
            }
        }
        void load(url, key);
        return () => controller.abort();
    }, [url, key, token]);

    if (!key || response?.key !== key) return { status: "loading" };
    return response.data === undefined ? { status: "error" } : { status: "ready", data: response.data };
}

export function useBoardPage(query: BoardQuery, attempt: number): Loadable<BoardPage> {
    const params = new URLSearchParams(filterParams(query));
    params.set("page", String(query.page));
    params.set("page_size", String(PAGE_SIZE));
    return useJson<BoardPage>(`/api/py/leaderboard/page?${params}`, attempt);
}

/** undefined while the session is unknown, null when signed out. */
export function useAccessToken(): string | null | undefined {
    const [token, setToken] = useState<string | null>();
    useEffect(() => {
        let active = true;
        supabase.auth.getSession().then(({ data }) => {
            if (active) setToken(data.session?.access_token ?? null);
        });
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setToken(session?.access_token ?? null);
        });
        return () => {
            active = false;
            subscription.unsubscribe();
        };
    }, []);
    return token;
}

export function useMyRank(query: BoardQuery, token: string | null | undefined, attempt: number): Loadable<MyRank> | null {
    const url = token ? `/api/py/leaderboard/me?${filterParams(query)}` : null;
    const result = useJson<MyRank>(url, attempt, token ?? undefined);
    return token ? result : null;
}

function subscribeClock(callback: () => void) {
    const id = window.setInterval(callback, 1000);
    return () => window.clearInterval(id);
}

/** Current time rounded down to `step` ms; null during server render. */
export function useNow(step = 30_000): Date | null {
    const now = useSyncExternalStore(
        subscribeClock,
        () => Math.floor(Date.now() / step) * step,
        () => null,
    );
    return now == null ? null : new Date(now);
}
