"use client";

import { Crown } from "lucide-react";
import { formatAccuracy, formatWpm, languageLabel } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatRelative } from "./query";
import type { RankedEntry } from "./use-leaderboard";

export const MY_ROW_ID = "leaderboard-me";

const RANK_COLORS: Record<number, string> = {
    1: "text-yellow-400",
    2: "text-slate-300",
    3: "text-amber-600",
};

function RankCell({ rank }: { rank: number }) {
    return (
        <TableCell className={cn("font-bold tabular-nums", RANK_COLORS[rank] ?? "text-muted-foreground")}>
            {rank === 1 ? (
                <>
                    <Crown aria-hidden className="size-5" strokeWidth={1.5} />
                    <span className="sr-only">1</span>
                </>
            ) : rank}
        </TableCell>
    );
}

function DateText({ value, now }: { value: string | null; now: Date | null }) {
    if (!value || !now) return <span>—</span>;
    return (
        <time dateTime={value} title={new Date(value).toLocaleString("en-US").toLowerCase()}>
            {formatRelative(value, now)}
        </time>
    );
}

function EntryCells({ entry, now, mine, action }: {
    entry: RankedEntry;
    now: Date | null;
    mine: boolean;
    action?: React.ReactNode;
}) {
    const language = languageLabel(entry.language);
    return (
        <>
            <RankCell rank={entry.rank} />
            <TableCell>
                <div className="flex min-w-0 items-center gap-2">
                    <span className={cn("truncate", entry.rank <= 3 ? "font-semibold" : "font-medium", mine && "text-vscode-blue")}>
                        {entry.username}
                    </span>
                    {mine && <span className="shrink-0 rounded-md bg-muted px-1.5 text-xs text-muted-foreground">you</span>}
                    {action}
                </div>
                <span className="block truncate text-xs text-muted-foreground md:hidden">
                    {language} · {entry.mode}
                    {entry.created_at && <span className="sm:hidden"> · <DateText value={entry.created_at} now={now} /></span>}
                </span>
            </TableCell>
            <TableCell numeric>
                <span className="block font-bold text-vscode-blue">{formatWpm(entry.wpm)}</span>
                <span className="block text-xs text-muted-foreground sm:hidden">{formatAccuracy(entry.accuracy)}</span>
            </TableCell>
            <TableCell numeric className="hidden text-muted-foreground sm:table-cell">{formatAccuracy(entry.accuracy)}</TableCell>
            <TableCell numeric className="hidden text-muted-foreground md:table-cell">{language}</TableCell>
            <TableCell numeric className="hidden text-muted-foreground md:table-cell">{entry.mode}</TableCell>
            <TableCell numeric className="hidden text-muted-foreground sm:table-cell">
                <DateText value={entry.created_at} now={now} />
            </TableCell>
        </>
    );
}

export function isMine(entry: RankedEntry, mine: RankedEntry | null | undefined) {
    return !!mine && entry.rank === mine.rank && entry.username === mine.username;
}

export function LeaderboardTable({
    entries,
    mine,
    now,
    onJump,
}: {
    entries: RankedEntry[];
    /** the signed-in user's entry for these filters */
    mine: RankedEntry | null | undefined;
    now: Date | null;
    onJump: () => void;
}) {
    const pinned = mine && !entries.some((entry) => isMine(entry, mine)) ? mine : null;
    return (
        // overflow-clip keeps the rounded corners without breaking the sticky footer row
        <div className="overflow-clip rounded-lg">
            <Table caption="ranked typing results">
                <TableHead>
                    <tr>
                        <TableHeaderCell className="w-10 sm:w-14">#</TableHeaderCell>
                        <TableHeaderCell>user</TableHeaderCell>
                        <TableHeaderCell numeric className="w-16 sm:w-20">wpm</TableHeaderCell>
                        <TableHeaderCell numeric className="hidden w-24 sm:table-cell">accuracy</TableHeaderCell>
                        <TableHeaderCell numeric className="hidden w-28 md:table-cell">language</TableHeaderCell>
                        <TableHeaderCell numeric className="hidden w-24 md:table-cell">mode</TableHeaderCell>
                        <TableHeaderCell numeric className="hidden w-24 sm:table-cell">date</TableHeaderCell>
                    </tr>
                </TableHead>
                <TableBody>
                    {entries.map((entry, index) => {
                        const own = isMine(entry, mine);
                        return (
                            <TableRow
                                key={`${entry.rank}-${entry.username}`}
                                id={own ? MY_ROW_ID : undefined}
                                aria-current={own ? "true" : undefined}
                                className={cn(
                                    "h-14 scroll-mt-24 border-0 [&>td:first-child]:rounded-l-lg [&>td:last-child]:rounded-r-lg",
                                    index % 2 === 1 && "bg-transparent",
                                    own && "bg-vscode-blue/10",
                                )}
                            >
                                <EntryCells entry={entry} now={now} mine={own} />
                            </TableRow>
                        );
                    })}
                </TableBody>
                {pinned && (
                    <tfoot>
                        <TableRow
                            aria-label="your rank"
                            className="h-14 border-0 [&>td]:sticky [&>td]:bottom-0 [&>td]:z-10 [&>td]:bg-card [&>td]:shadow-[inset_0_1px_0_var(--color-vscode-blue)] [&>td:first-child]:rounded-bl-lg [&>td:last-child]:rounded-br-lg"
                        >
                            <EntryCells
                                entry={pinned}
                                now={now}
                                mine
                                action={(
                                    <Button variant="link" size="inline" className="shrink-0 text-xs text-muted-foreground" onClick={onJump}>
                                        jump
                                    </Button>
                                )}
                            />
                        </TableRow>
                    </tfoot>
                )}
            </Table>
        </div>
    );
}
