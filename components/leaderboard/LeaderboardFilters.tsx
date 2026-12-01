"use client";

import { LABELS, LANGUAGES, type Language } from "@/lib/languages";
import { PillGroup, PillOption } from "@/components/ui/segmented-control";
import { SectionHeading } from "@/components/ui/page-shell";
import { Select } from "@/components/ui/select";
import { BOARD_MODES, TIMEFRAME_LABELS, type BoardMode, type BoardQuery, type Timeframe } from "./query";

const ALL = "all";
const LANGUAGE_OPTIONS = [
    { value: ALL, label: "all languages" },
    ...LANGUAGES.map((value) => ({ value, label: LABELS[value] })),
];
const MODE_OPTIONS: { value: BoardMode | null; label: string }[] = [
    { value: null, label: "all modes" },
    ...BOARD_MODES.map((value) => ({ value, label: value })),
];

// Horizontal pill rows on small screens, a vertical sidebar list on lg.
const GROUP = "lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-0.5 lg:rounded-lg lg:p-1.5";
const OPTION = "lg:px-2.5 lg:py-1.5 lg:text-left";

function FilterGroup({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
    return (
        <div className="flex flex-col gap-1.5">
            <SectionHeading id={id} className="text-xs">{title}</SectionHeading>
            {children}
        </div>
    );
}

export function LeaderboardFilters({
    query,
    timeframes,
    onChange,
}: {
    query: BoardQuery;
    timeframes: readonly Timeframe[];
    onChange: (next: Partial<BoardQuery>) => void;
}) {
    return (
        <nav aria-label="leaderboard filters" className="flex flex-col gap-4 lg:sticky lg:top-6">
            <FilterGroup id="board-filter" title="board">
                <PillGroup label="board" className={GROUP}>
                    {timeframes.map((timeframe) => (
                        <PillOption
                            key={timeframe}
                            active={query.timeframe === timeframe}
                            className={OPTION}
                            onClick={() => onChange({ timeframe })}
                        >
                            {TIMEFRAME_LABELS[timeframe]}
                        </PillOption>
                    ))}
                </PillGroup>
            </FilterGroup>

            <FilterGroup id="language-filter" title="language">
                <Select
                    label="language"
                    options={LANGUAGE_OPTIONS}
                    value={query.language ?? ALL}
                    onChange={(value) => onChange({ language: value === ALL ? null : (value as Language) })}
                    className="w-full sm:w-auto lg:w-full"
                />
            </FilterGroup>

            <FilterGroup id="mode-filter" title="mode">
                <PillGroup label="mode" className={GROUP}>
                    {MODE_OPTIONS.map((option) => (
                        <PillOption
                            key={option.value ?? ALL}
                            active={query.mode === option.value}
                            className={OPTION}
                            onClick={() => onChange({ mode: option.value })}
                        >
                            {option.label}
                        </PillOption>
                    ))}
                </PillGroup>
            </FilterGroup>
        </nav>
    );
}
