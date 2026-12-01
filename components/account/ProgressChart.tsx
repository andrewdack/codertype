"use client";

import { useState } from "react";
import { CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatAccuracy, formatWpm, languageLabel } from "@/lib/format";
import { Section } from "@/components/ui/page-shell";
import { Select } from "@/components/ui/select";
import { EmptyState } from "@/components/ui/states";
import { ALL, LANGUAGE_FILTER_OPTIONS, MODE_FILTER_OPTIONS, filterValue, localDate } from "./options";
import { progressSeries, type ProgressPoint, type ResultRow } from "./stats";

const LIMIT = 100;
const TICK = { fill: "var(--muted-foreground)", fontSize: 11 };

function ProgressTooltip({ active, payload }: { active?: boolean; payload?: ReadonlyArray<{ payload?: ProgressPoint }> }) {
    const point = payload?.[0]?.payload;
    if (!active || !point) return null;
    return (
        <div className="flex flex-col gap-0.5 rounded-md bg-background px-3 py-2 font-mono text-xs shadow-2xl">
            <span className="text-muted-foreground">
                test {point.test} · {localDate(point.created_at, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
            </span>
            <span className="text-muted-foreground">{languageLabel(point.language)} · {point.mode}</span>
            <span className="tabular-nums text-vscode-blue">{formatWpm(point.wpm)} wpm</span>
            <span className="tabular-nums text-foreground">{formatWpm(point.average)} avg (10)</span>
            <span className="tabular-nums text-muted-foreground">{formatAccuracy(point.accuracy)} accuracy</span>
        </div>
    );
}

function LegendItem({ className, label }: { className: string; label: string }) {
    return (
        <span className="flex items-center gap-1.5">
            <span aria-hidden className={`inline-block h-0.5 w-4 ${className}`} />
            {label}
        </span>
    );
}

export function ProgressChart({ results }: { results: ResultRow[] }) {
    const [language, setLanguage] = useState(ALL);
    const [mode, setMode] = useState(ALL);
    const series = progressSeries(results, { language: filterValue(language), mode: filterValue(mode) }, LIMIT);
    const latest = series.at(-1);

    return (
        <Section
            title="progress"
            description={`last ${LIMIT} tests with a 10-test rolling average`}
            id="progress"
            actions={
                <div className="flex flex-wrap gap-2">
                    <Select label="progress language" options={LANGUAGE_FILTER_OPTIONS} value={language} onChange={setLanguage} />
                    <Select label="progress mode" options={MODE_FILTER_OPTIONS} value={mode} onChange={setMode} />
                </div>
            }
        >
            <div className="flex flex-col gap-2 rounded-lg bg-card p-4">
                {series.length === 0 ? (
                    <EmptyState className="h-56" title="no tests match these filters" />
                ) : (
                    <>
                        <div
                            className="h-56"
                            role="img"
                            aria-label={`wpm over your last ${series.length} tests${latest ? `, current 10-test average ${formatWpm(latest.average)} wpm` : ""}`}
                        >
                            <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 224 }}>
                                <ComposedChart data={series} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
                                    <CartesianGrid stroke="var(--muted)" vertical={false} />
                                    <XAxis dataKey="test" tick={TICK} tickLine={false} axisLine={false} minTickGap={24} />
                                    <YAxis yAxisId="wpm" tick={TICK} tickLine={false} axisLine={false} width={32} allowDecimals={false} />
                                    <YAxis yAxisId="accuracy" orientation="right" domain={[50, 100]} tick={TICK} tickLine={false} axisLine={false} width={32} tickFormatter={(value: number) => `${value}%`} />
                                    <Tooltip content={<ProgressTooltip />} cursor={{ stroke: "var(--muted-foreground)", strokeOpacity: 0.4 }} />
                                    <Line yAxisId="accuracy" dataKey="accuracy" name="accuracy" stroke="var(--muted-foreground)" strokeOpacity={0.6} strokeDasharray="3 3" strokeWidth={1} dot={false} isAnimationActive={false} />
                                    <Line yAxisId="wpm" dataKey="wpm" name="wpm" stroke="var(--vscode-blue)" strokeOpacity={0.35} strokeWidth={1} dot={{ r: 2, fill: "var(--vscode-blue)", strokeWidth: 0 }} activeDot={{ r: 4 }} isAnimationActive={false} />
                                    <Line yAxisId="wpm" dataKey="average" name="average (10)" stroke="var(--foreground)" strokeWidth={2} dot={false} isAnimationActive={false} />
                                </ComposedChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="flex flex-wrap justify-end gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            <LegendItem className="bg-vscode-blue" label="wpm" />
                            <LegendItem className="bg-foreground" label="average (10)" />
                            <LegendItem className="border-t border-dashed border-muted-foreground bg-transparent" label="accuracy" />
                        </div>
                    </>
                )}
            </div>
        </Section>
    );
}
