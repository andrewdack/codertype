"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { formatAccuracy, formatWpm, languageLabel } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/ui/page-shell";
import { Select } from "@/components/ui/select";
import { EmptyState } from "@/components/ui/states";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { ALL, LANGUAGE_FILTER_OPTIONS, MODE_FILTER_OPTIONS, filterValue, localDate } from "./options";
import { filterResults, isCounted, sortResults, type ResultRow, type SortDirection, type SortKey } from "./stats";

const PAGE = 20;

function SortHeader({ label, column, sort, onSort, className }: {
    label: string;
    column: SortKey;
    sort: { key: SortKey; direction: SortDirection };
    onSort: (key: SortKey) => void;
    className?: string;
}) {
    const active = sort.key === column;
    const Arrow = sort.direction === "asc" ? ArrowUp : ArrowDown;
    return (
        <TableHeaderCell
            numeric={column !== "created_at"}
            aria-sort={active ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}
            className={className}
        >
            <button
                type="button"
                onClick={() => onSort(column)}
                className={cn(
                    "inline-flex items-center gap-1 rounded transition-colors",
                    active ? "text-vscode-blue" : "hover:text-foreground",
                )}
            >
                {label}
                <Arrow aria-hidden className={cn("size-3", !active && "invisible")} strokeWidth={1.5} />
            </button>
        </TableHeaderCell>
    );
}

function shortDate(value: string): string {
    const date = new Date(value);
    const sameYear = date.getFullYear() === new Date().getFullYear();
    return localDate(date, sameYear ? { month: "short", day: "numeric" } : { month: "short", day: "numeric", year: "2-digit" });
}

export function ResultHistory({ results, truncated }: { results: ResultRow[]; truncated: boolean }) {
    const [language, setLanguage] = useState(ALL);
    const [mode, setMode] = useState(ALL);
    const [sort, setSort] = useState<{ key: SortKey; direction: SortDirection }>({ key: "created_at", direction: "desc" });
    const [visible, setVisible] = useState(PAGE);

    const filtered = filterResults(results, { language: filterValue(language), mode: filterValue(mode) });
    const rows = sortResults(filtered, sort.key, sort.direction).slice(0, visible);

    function onSort(key: SortKey) {
        setSort((current) => current.key === key
            ? { key, direction: current.direction === "desc" ? "asc" : "desc" }
            : { key, direction: "desc" });
        setVisible(PAGE);
    }

    return (
        <Section
            title="history"
            description={`${filtered.length.toLocaleString("en-US")} ${filtered.length === 1 ? "result" : "results"}${truncated ? " (latest only)" : ""}`}
            id="history"
            actions={
                <div className="flex flex-wrap gap-2">
                    <Select label="history language" options={LANGUAGE_FILTER_OPTIONS} value={language} onChange={(value) => { setLanguage(value); setVisible(PAGE); }} />
                    <Select label="history mode" options={MODE_FILTER_OPTIONS} value={mode} onChange={(value) => { setMode(value); setVisible(PAGE); }} />
                </div>
            }
        >
            {filtered.length === 0 ? (
                <EmptyState className="rounded-lg bg-card" title="no results match these filters" />
            ) : (
                <>
                    <div className="overflow-hidden rounded-lg">
                        <Table caption="result history">
                            <TableHead>
                                <tr>
                                    <SortHeader label="wpm" column="wpm" sort={sort} onSort={onSort} className="w-[15%] pl-4" />
                                    <SortHeader label="acc" column="accuracy" sort={sort} onSort={onSort} className="w-[20%] sm:w-[14%]" />
                                    <TableHeaderCell className="pl-4">language</TableHeaderCell>
                                    <TableHeaderCell className="w-[16%]">mode</TableHeaderCell>
                                    <SortHeader label="time" column="duration" sort={sort} onSort={onSort} className="hidden w-[12%] sm:table-cell" />
                                    <SortHeader label="date" column="created_at" sort={sort} onSort={onSort} className="w-[22%] pr-4 text-right sm:w-[16%]" />
                                </tr>
                            </TableHead>
                            <TableBody>
                                {rows.map((result) => {
                                    const counted = isCounted(result);
                                    return (
                                        <TableRow key={result.id}>
                                            <TableCell numeric className={cn("pl-4", counted ? "text-vscode-blue" : "text-muted-foreground")}>
                                                <span title={counted ? undefined : "accuracy under 50%, not counted"}>{formatWpm(result.wpm)}</span>
                                                {!counted && <span className="sr-only"> (not counted)</span>}
                                            </TableCell>
                                            <TableCell numeric>{formatAccuracy(result.accuracy)}</TableCell>
                                            <TableCell className="truncate pl-4 text-foreground">{languageLabel(result.language)}</TableCell>
                                            <TableCell className="truncate text-muted-foreground">{result.mode}</TableCell>
                                            <TableCell numeric className="hidden text-muted-foreground sm:table-cell">{Math.round(result.duration)}s</TableCell>
                                            <TableCell className="whitespace-nowrap pr-4 text-right text-xs tabular-nums text-muted-foreground">
                                                <time
                                                    dateTime={result.created_at}
                                                    title={localDate(result.created_at, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}
                                                >
                                                    {shortDate(result.created_at)}
                                                </time>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
                        <span role="status" className="tabular-nums">showing {rows.length} of {filtered.length.toLocaleString("en-US")}</span>
                        {rows.length < filtered.length && (
                            <Button variant="secondary" size="sm" onClick={() => setVisible((count) => count + PAGE)}>load more</Button>
                        )}
                    </div>
                </>
            )}
        </Section>
    );
}
