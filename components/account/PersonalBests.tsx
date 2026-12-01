"use client";

import { useState } from "react";
import { formatAccuracy, formatWpm, languageLabel } from "@/lib/format";
import { Section } from "@/components/ui/page-shell";
import { Select } from "@/components/ui/select";
import { ALL, LANGUAGE_FILTER_OPTIONS, filterValue, localDate } from "./options";
import { LENGTH_PB_MODES, TIME_PB_MODES, personalBests, type PbMode, type PersonalBest, type ResultRow } from "./stats";

const LABELS: Record<PbMode, string> = {
    "15s": "15 seconds",
    "30s": "30 seconds",
    "60s": "60 seconds",
    "120s": "120 seconds",
    short: "short",
    medium: "medium",
    long: "long",
};

function BestCell({ mode, best, showLanguage }: { mode: PbMode; best: PersonalBest | null; showLanguage: boolean }) {
    return (
        <div className="flex min-w-0 flex-col items-center gap-1 text-center">
            <dt className="text-xs text-muted-foreground">{LABELS[mode]}</dt>
            <dd className={best ? "text-3xl font-bold tabular-nums text-vscode-blue" : "text-3xl tabular-nums text-muted-foreground"}>
                {best ? formatWpm(best.wpm) : "—"}
            </dd>
            <dd className="text-xs tabular-nums text-foreground">{best ? formatAccuracy(best.accuracy) : "no result"}</dd>
            {best && (
                <dd className="truncate text-xs text-muted-foreground">
                    {showLanguage && <>{languageLabel(best.language)} · </>}
                    <time dateTime={best.created_at}>{localDate(best.created_at, { month: "short", day: "numeric", year: "2-digit" })}</time>
                </dd>
            )}
        </div>
    );
}

function BestPanel({ label, modes, bests, showLanguage, className }: {
    label: string;
    modes: readonly PbMode[];
    bests: Record<PbMode, PersonalBest | null>;
    showLanguage: boolean;
    className: string;
}) {
    return (
        <dl aria-label={label} className={`grid gap-2 rounded-lg bg-card px-2 py-4 ${className}`}>
            {modes.map((mode) => <BestCell key={mode} mode={mode} best={bests[mode]} showLanguage={showLanguage} />)}
        </dl>
    );
}

export function PersonalBests({ results }: { results: ResultRow[] }) {
    const [language, setLanguage] = useState(ALL);
    const bests = personalBests(results, filterValue(language));
    const showLanguage = language === ALL;
    return (
        <Section
            title="personal bests"
            description="best wpm per mode, runs under 50% accuracy excluded"
            id="personal-bests"
            actions={<Select label="personal bests language" options={LANGUAGE_FILTER_OPTIONS} value={language} onChange={setLanguage} />}
        >
            <div className="grid gap-3 sm:grid-cols-[4fr_3fr]">
                <BestPanel label="time modes" modes={TIME_PB_MODES} bests={bests} showLanguage={showLanguage} className="grid-cols-4" />
                <BestPanel label="length modes" modes={LENGTH_PB_MODES} bests={bests} showLanguage={showLanguage} className="grid-cols-3" />
            </div>
        </Section>
    );
}
