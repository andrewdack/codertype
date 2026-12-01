"use client";

import { useEffect, useState } from "react";
import { LABELS, LANGUAGES, type Language } from "@/lib/languages";
import { RESULT_MODES, formatAccuracy, formatWpm, languageLabel } from "@/lib/format";
import { PageHeader, PageShell } from "@/components/ui/page-shell";
import { SegmentedControl, type SegmentedOption } from "@/components/ui/segmented-control";
import { SkeletonRows } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";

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

const LANGUAGE_OPTIONS: SegmentedOption<Language | null>[] = [
    { value: null, label: "all languages" },
    ...LANGUAGES.map((value) => ({ value, label: LABELS[value] })),
];

const MODE_OPTIONS: SegmentedOption<string | null>[] = [
    { value: null, label: "all modes" },
    ...RESULT_MODES.map((value) => ({ value, label: value })),
];

export default function LeaderboardPage() {
    const [language, setLanguage] = useState<Language | null>(null);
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
        <PageShell>
            <PageHeader title="leaderboard" subtitle="best result per user for the selected filters" />

            <div className="flex flex-col gap-3">
                <SegmentedControl label="language" options={LANGUAGE_OPTIONS} value={language} onChange={setLanguage} />
                <SegmentedControl label="mode" options={MODE_OPTIONS} value={mode} onChange={setMode} />
            </div>

            {!currentResponse ? (
                <SkeletonRows rows={8} />
            ) : !entries ? (
                <ErrorState message="couldn’t load the leaderboard" onRetry={() => setAttempt((value) => value + 1)} />
            ) : entries.length === 0 ? (
                <EmptyState title="no results for these filters" description="finish a test while signed in to claim a spot" />
            ) : (
                <Table caption="ranked typing results">
                    <TableHead>
                        <tr>
                            <TableHeaderCell className="w-9 sm:w-12">#</TableHeaderCell>
                            <TableHeaderCell>user</TableHeaderCell>
                            <TableHeaderCell numeric className="w-14 sm:w-20">wpm</TableHeaderCell>
                            <TableHeaderCell numeric className="w-20">accuracy</TableHeaderCell>
                            <TableHeaderCell numeric className="hidden w-28 sm:table-cell">language</TableHeaderCell>
                            <TableHeaderCell numeric className="hidden w-20 sm:table-cell">mode</TableHeaderCell>
                        </tr>
                    </TableHead>
                    <TableBody>
                        {entries.map((entry, index) => {
                            const rank = index + 1;
                            const label = languageLabel(entry.language);
                            return (
                                <TableRow key={`${entry.username}-${rank}`}>
                                    <TableCell className={`font-bold tabular-nums ${RANK_COLORS[rank] ?? "text-muted-foreground"}`}>{rank}</TableCell>
                                    <TableCell>
                                        <span className="block truncate font-medium">{entry.username}</span>
                                        <span className="block text-xs text-muted-foreground sm:hidden">{label} · {entry.mode}</span>
                                    </TableCell>
                                    <TableCell numeric className="font-bold text-vscode-blue">{formatWpm(entry.wpm)}</TableCell>
                                    <TableCell numeric className="text-muted-foreground">{formatAccuracy(entry.accuracy)}</TableCell>
                                    <TableCell numeric className="hidden text-muted-foreground sm:table-cell">{label}</TableCell>
                                    <TableCell numeric className="hidden text-muted-foreground sm:table-cell">{entry.mode}</TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            )}
        </PageShell>
    );
}
