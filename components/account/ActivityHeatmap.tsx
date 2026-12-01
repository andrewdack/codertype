"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Section } from "@/components/ui/page-shell";
import { cn } from "@/lib/utils";
import { localDate } from "./options";
import { activity, type ActivityDay, type ResultRow } from "./stats";

const WEEKDAYS = ["", "mon", "", "wed", "", "fri", ""];

function level(count: number, max: number): string {
    if (count === 0) return "bg-muted";
    const ratio = count / Math.max(max, 1);
    if (ratio <= 0.25) return "bg-vscode-blue/30";
    if (ratio <= 0.5) return "bg-vscode-blue/55";
    if (ratio <= 0.75) return "bg-vscode-blue/80";
    return "bg-vscode-blue";
}

function plural(count: number, word: string): string {
    return `${count.toLocaleString("en-US")} ${word}${count === 1 ? "" : "s"}`;
}

function describe(day: ActivityDay): string {
    return `${day.count === 0 ? "no tests" : plural(day.count, "test")} on ${localDate(day.date, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}`;
}

export function ActivityHeatmap({ results }: { results: ResultRow[] }) {
    const data = useMemo(() => activity(results), [results]);
    const [hovered, setHovered] = useState<ActivityDay | null>(null);
    const scroller = useRef<HTMLDivElement>(null);

    useEffect(() => {
        // on narrow screens start at the most recent weeks
        const element = scroller.current;
        if (element) element.scrollLeft = element.scrollWidth;
    }, []);

    const summary = `${plural(data.currentStreak, "day")} current streak · ${plural(data.longestStreak, "day")} longest · ${plural(data.activeDays, "active day")}`;

    return (
        <Section title="activity" description={`${plural(data.total, "test")} in the last year`} id="activity">
            <div className="flex flex-col gap-3 rounded-lg bg-card p-4">
                <div ref={scroller} className="overflow-x-auto pb-1 [scrollbar-color:var(--muted)_transparent] [scrollbar-width:thin]">
                    <div
                        role="img"
                        aria-label={`tests per day over the last year: ${plural(data.total, "test")}, ${summary}`}
                        className="grid min-w-[560px] gap-[3px] text-[10px] leading-none text-muted-foreground"
                        style={{
                            gridTemplateColumns: `auto repeat(${data.weeks.length}, minmax(0, 1fr))`,
                            gridTemplateRows: "auto repeat(7, auto)",
                            gridAutoFlow: "column",
                        }}
                        onMouseLeave={() => setHovered(null)}
                    >
                        <span aria-hidden />
                        {WEEKDAYS.map((label, index) => (
                            <span key={index} aria-hidden className="flex items-center pr-1">{label}</span>
                        ))}
                        {data.weeks.map((week, index) => {
                            const month = week[0].date.getMonth();
                            const showMonth = index === 0 ? week[0].date.getDate() <= 7 : month !== data.weeks[index - 1][0].date.getMonth();
                            return [
                                <span key={`${week[0].key}-month`} aria-hidden className="overflow-visible whitespace-nowrap pb-1">
                                    {showMonth ? localDate(week[0].date, { month: "short" }) : ""}
                                </span>,
                                ...week.map((day) => (
                                    <span
                                        key={day.key}
                                        aria-hidden
                                        title={day.future ? undefined : describe(day)}
                                        onMouseEnter={() => setHovered(day.future ? null : day)}
                                        className={cn(
                                            "aspect-square w-full rounded-[2px]",
                                            day.future ? "bg-transparent" : level(day.count, data.max),
                                            hovered?.key === day.key && "outline outline-1 outline-foreground",
                                        )}
                                    />
                                )),
                            ];
                        })}
                    </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-muted-foreground">
                    <p aria-live="polite" className="tabular-nums">{hovered ? describe(hovered) : summary}</p>
                    <div aria-hidden className="flex items-center gap-1">
                        less
                        {["bg-muted", "bg-vscode-blue/30", "bg-vscode-blue/55", "bg-vscode-blue/80", "bg-vscode-blue"].map((color) => (
                            <span key={color} className={cn("size-2.5 rounded-[2px]", color)} />
                        ))}
                        more
                    </div>
                </div>
            </div>
        </Section>
    );
}
