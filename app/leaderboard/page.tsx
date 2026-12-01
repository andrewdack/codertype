"use client";

import { useEffect, useState } from "react";
import { LABELS, LANGUAGES, type Language } from "@/lib/snippets";

type Entry = {
    username: string;
    wpm: number;
    accuracy: number;
    language: Language;
    mode: string;
};

const RANK_COLORS: Record<number, string> = {
    1: "text-yellow-400",
    2: "text-slate-300",
    3: "text-amber-600",
};

const MODES = ["15s", "30s", "60s", "120s", "infinite", "short", "medium", "long"];

function FilterPill({
    label,
    active,
    onClick,
}: {
    label: string;
    active: boolean;
    onClick: () => void;
}) {
    return (
        <button
            onClick={onClick}
            aria-pressed={active}
            className={`px-3 py-1 rounded-md text-xs transition-colors cursor-pointer ${
                active
                    ? "bg-card text-foreground"
                    : "text-muted-foreground hover:text-foreground"
            }`}
        >
            {label}
        </button>
    );
}

export default function LeaderboardPage() {
    const [language, setLanguage] = useState<string | null>(null);
    const [mode, setMode] = useState<string | null>(null);
    const [attempt, setAttempt] = useState(0);
    const [response, setResponse] = useState<{ key: string; entries?: Entry[] }>();

    const params = new URLSearchParams();
    if (language) params.set("language", language);
    if (mode) params.set("mode", mode);
    const query = params.toString();
    const requestKey = `${attempt}:${query}`;
    const currentResponse = response?.key === requestKey ? response : undefined;
    const entries = currentResponse?.entries;

    useEffect(() => {
        const controller = new AbortController();
        async function load() {
            try {
                const result = await fetch(`/api/py/leaderboard?${query}`, {
                    signal: controller.signal,
                });
                if (!result.ok) throw new Error("Leaderboard request failed");
                const data: unknown = await result.json();
                if (!Array.isArray(data)) throw new Error("Invalid leaderboard response");
                if (!controller.signal.aborted) setResponse({ key: requestKey, entries: data });
            } catch {
                if (!controller.signal.aborted) setResponse({ key: requestKey });
            }
        }
        void load();
        return () => controller.abort();
    }, [query, requestKey]);

    return (
        <main className="flex-1 flex justify-center px-4 sm:px-6 py-10">
            <div className="w-full min-w-0 max-w-2xl flex flex-col gap-8">
                <div className="flex flex-col gap-1">
                    <h1 className="text-3xl font-bold text-vscode-blue">leaderboard</h1>
                    <p className="text-muted-foreground text-sm">
                        best result per user for the selected filters
                    </p>
                </div>

                {/* filters */}
                <div className="flex flex-col gap-3">
                    <div className="flex flex-wrap gap-1">
                        <FilterPill label="all languages" active={language === null} onClick={() => setLanguage(null)} />
                        {LANGUAGES.map((l) => (
                            <FilterPill key={l} label={LABELS[l]} active={language === l} onClick={() => setLanguage(l)} />
                        ))}
                    </div>
                    <div className="flex flex-wrap gap-1">
                        <FilterPill label="all modes" active={mode === null} onClick={() => setMode(null)} />
                        {MODES.map((m) => (
                            <FilterPill key={m} label={m} active={mode === m} onClick={() => setMode(m)} />
                        ))}
                    </div>
                </div>

                {!currentResponse ? (
                    <p role="status" className="py-6 text-center text-sm text-muted-foreground">loading…</p>
                ) : !entries ? (
                    <div className="flex items-center justify-center gap-3 py-6 text-sm">
                        <p role="alert">couldn’t load the leaderboard</p>
                        <button className="underline" onClick={() => setAttempt((value) => value + 1)}>retry</button>
                    </div>
                ) : entries.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">no results for these filters</p>
                ) : (
                    <table className="w-full table-fixed text-left text-sm">
                        <caption className="sr-only">Ranked typing results</caption>
                        <thead className="text-xs text-muted-foreground">
                            <tr>
                                <th scope="col" className="w-9 px-2 py-2 sm:w-12">#</th>
                                <th scope="col" className="px-2 py-2">user</th>
                                <th scope="col" className="w-14 px-2 py-2 text-right sm:w-20">wpm</th>
                                <th scope="col" className="w-20 px-2 py-2 text-right">accuracy</th>
                                <th scope="col" className="hidden w-28 px-2 py-2 text-right sm:table-cell">language</th>
                                <th scope="col" className="hidden w-20 px-2 py-2 text-right sm:table-cell">mode</th>
                            </tr>
                        </thead>
                        <tbody>
                            {entries.map((entry, index) => {
                                const rank = index + 1;
                                const label = LABELS[entry.language] ?? entry.language;
                                return (
                                    <tr key={`${entry.username}-${rank}`} className="border-t border-border bg-card">
                                        <td className={`px-2 py-3 font-bold tabular-nums ${RANK_COLORS[rank] ?? "text-muted-foreground"}`}>{rank}</td>
                                        <td className="px-2 py-3">
                                            <span className="block truncate font-medium">{entry.username}</span>
                                            <span className="block text-xs text-muted-foreground sm:hidden">{label} · {entry.mode}</span>
                                        </td>
                                        <td className="px-2 py-3 text-right font-bold tabular-nums text-vscode-blue">{Math.floor(entry.wpm)}</td>
                                        <td className="px-2 py-3 text-right tabular-nums text-muted-foreground">{entry.accuracy.toFixed(1)}%</td>
                                        <td className="hidden px-2 py-3 text-right text-muted-foreground sm:table-cell">{label}</td>
                                        <td className="hidden px-2 py-3 text-right text-muted-foreground sm:table-cell">{entry.mode}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>
        </main>
    );
}
