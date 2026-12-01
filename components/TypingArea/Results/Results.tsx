"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ChevronRight, Copy, Crown, Repeat } from "lucide-react";
import { WPMpoint } from "@/hooks/useEngine";
import type { Language } from "@/lib/languages";
import { formatAccuracy, formatWpm, languageLabel, resultMode } from "@/lib/format";
import {
    INVALID_LABELS,
    afk as afkStats,
    characterBreakdown,
    consistency as consistencyStat,
    formatClock,
    invalidReason,
    isNewBest,
    shareText,
} from "@/lib/results";
import { TypingSettings } from "@/components/TypingSettingsSelector";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { TextLink } from "@/components/ui/text-link";
import { Tooltip } from "@/components/ui/tooltip";
import { toast } from "@/components/ui/toast";
import { useSetting } from "@/lib/settings";
import { cn } from "@/lib/utils";
import StatChart from "./StatChart";
import { countSessionTest, sessionSeconds } from "./session";
import { useSaveResult, type SaveStatus } from "./useSaveResult";

interface ResultsProps {
    errors: number;
    accuracyPercentage: number;
    total: number;
    rawwpm: number;
    adjwpm: number;
    durationMilliseconds: number;
    settings: TypingSettings;
    language: Language;
    wpmHistory: WPMpoint[];
    code: string;
    typed: string;
    repeated?: boolean;
    onNext: () => void;
    onRepeat: () => void;
}

/** Hover/focus shows the precise value; the big number stays whole. */
function StatValue({ precise, className, children }: { precise: string; className?: string; children: React.ReactNode }) {
    return (
        <Tooltip content={precise} side="top">
            <span tabIndex={0} aria-label={precise} className={cn("w-fit rounded tabular-nums", className)}>
                {children}
            </span>
        </Tooltip>
    );
}

function MainStat({ label, value, precise, children }: {
    label: string;
    value: string;
    precise: string;
    children?: React.ReactNode;
}) {
    return (
        <div className="flex flex-col gap-1">
            <span className="text-xl sm:text-2xl text-muted-foreground">{label}</span>
            <StatValue precise={precise} className="text-6xl sm:text-7xl font-bold leading-none text-vscode-blue">
                {value}
            </StatValue>
            {children}
        </div>
    );
}

function SecondaryStat({ label, value, precise, sub, valueClassName }: {
    label: string;
    value: React.ReactNode;
    precise?: string;
    sub?: React.ReactNode;
    valueClassName?: string;
}) {
    const valueClass = cn("text-xl sm:text-2xl font-bold leading-tight text-vscode-blue", valueClassName);
    return (
        <div className="flex min-w-0 flex-col gap-1">
            <span className="text-xs sm:text-sm text-muted-foreground">{label}</span>
            {precise ? (
                <StatValue precise={precise} className={valueClass}>{value}</StatValue>
            ) : (
                <span className={valueClass}>{value}</span>
            )}
            {sub && <span className="flex flex-col text-xs text-muted-foreground tabular-nums">{sub}</span>}
        </div>
    );
}

function SaveMessage({ status, invalidLabel, onRetry }: { status: SaveStatus; invalidLabel?: string; onRetry: () => void }) {
    if (status === "failed") {
        return (
            <p role="alert" className="text-center text-sm text-destructive">
                couldn’t save your result.{" "}
                <Button variant="link" size="inline" onClick={onRetry}>retry</Button>
            </p>
        );
    }
    return (
        <p role="status" className="text-center text-sm text-muted-foreground">
            {status === "saving" && "saving your result…"}
            {status === "invalid" && `not saved: ${invalidLabel}.`}
            {status === "guest" && (
                <>
                    <TextLink href="/signin">sign in</TextLink> to save this result
                </>
            )}
            {status === "saved" && (
                <>
                    result saved. <TextLink href="/account">view your history</TextLink>
                </>
            )}
        </p>
    );
}

function ActionButton({ label, shortcut, onClick, children }: {
    label: string;
    shortcut?: string;
    onClick: () => void;
    children: React.ReactNode;
}) {
    return (
        <Tooltip
            side="bottom"
            content={
                <span className="flex items-center gap-1.5">
                    {label}
                    {shortcut && <Kbd>{shortcut}</Kbd>}
                </span>
            }
        >
            <Button variant="ghost" size="icon" aria-label={label} onClick={onClick} className="px-6">
                {children}
            </Button>
        </Tooltip>
    );
}

export default function Results({
    errors,
    accuracyPercentage,
    total,
    rawwpm,
    adjwpm,
    durationMilliseconds,
    settings,
    language,
    wpmHistory,
    code,
    typed,
    repeated = false,
    onNext,
    onRepeat,
}: ResultsProps) {
    const [quickRestart] = useSetting("quickRestart");
    const [runId] = useState(() => crypto.randomUUID());
    const [testNumber] = useState(() => countSessionTest(runId));
    const [sessionTime] = useState(sessionSeconds);

    const timeSec = durationMilliseconds / 1000;
    const mode = resultMode({ mode: settings.type, time: settings.time, length: settings.length });
    const modeLabel = settings.type === "time" ? `time ${mode}` : `length ${mode}`;
    const label = languageLabel(language);
    const consistency = consistencyStat(wpmHistory);
    const afk = afkStats(wpmHistory);
    const characters = characterBreakdown(code, typed, total, errors);
    const invalid = invalidReason({
        accuracy: accuracyPercentage,
        durationMs: durationMilliseconds,
        totalTyped: total,
        afkPercent: afk.percent,
    });
    const invalidLabel = invalid ? INVALID_LABELS[invalid] : undefined;

    const { status, previousWpm, retry } = useSaveResult(
        { wpm: adjwpm, accuracy: accuracyPercentage, language, mode, duration: timeSec, run_id: runId },
        invalid !== null,
    );
    const personalBest = (status === "saved" || status === "guest") && isNewBest(adjwpm, previousWpm);
    const flags = [invalidLabel && `invalid (${invalidLabel})`, repeated && "repeated"].filter(Boolean) as string[];
    const nextShortcut = quickRestart === "off" ? "enter" : quickRestart;

    async function copyResult() {
        const text = shareText({
            wpm: adjwpm,
            accuracy: accuracyPercentage,
            rawWpm: rawwpm,
            consistency,
            language: label,
            mode: modeLabel,
            url: window.location.origin,
        });
        try {
            await navigator.clipboard.writeText(text);
            toast.success("result copied to clipboard");
        } catch {
            toast.error("couldn’t copy your result");
        }
    }

    return (
        <section aria-label="test results" className="flex w-full flex-col gap-8">
            <div className="grid gap-8 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center lg:gap-12">
                <div className="flex gap-10 sm:gap-16 lg:flex-col lg:gap-6">
                    <MainStat label="wpm" value={formatWpm(adjwpm)} precise={`${adjwpm.toFixed(2)} wpm`}>
                        {personalBest && (
                            <motion.span
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 0.15 }}
                                role="status"
                                className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-md bg-card px-2 py-1 text-xs text-vscode-blue"
                            >
                                <Crown aria-hidden className="size-3.5" strokeWidth={1.5} />
                                new personal best
                                <span className="text-muted-foreground">(was {formatWpm(previousWpm)})</span>
                            </motion.span>
                        )}
                    </MainStat>
                    <MainStat
                        label="acc"
                        value={`${Math.floor(accuracyPercentage)}%`}
                        precise={`${formatAccuracy(accuracyPercentage, 2)} · ${characters.correct} correct · ${characters.incorrect} incorrect`}
                    />
                </div>
                <StatChart statHistory={wpmHistory} />
            </div>

            <div className="flex flex-wrap gap-x-10 gap-y-6 sm:gap-x-14">
                <SecondaryStat
                    label="test type"
                    value={modeLabel}
                    valueClassName="text-base sm:text-lg"
                    sub={<span>{label}</span>}
                />
                <SecondaryStat label="raw" value={formatWpm(rawwpm)} precise={`${rawwpm.toFixed(2)} wpm`} />
                <SecondaryStat
                    label="characters"
                    value={`${characters.correct}/${characters.incorrect}/${characters.uncorrected}`}
                    precise={`correct / incorrect / uncorrected: ${characters.correct} / ${characters.incorrect} / ${characters.uncorrected}`}
                />
                <SecondaryStat
                    label="consistency"
                    value={consistency === null ? "—" : `${Math.round(consistency)}%`}
                    precise={consistency === null ? "not enough data" : formatAccuracy(consistency, 2)}
                />
                <SecondaryStat
                    label="time"
                    value={`${Math.round(timeSec)}s`}
                    precise={`${timeSec.toFixed(2)}s${afk.seconds ? ` (${afk.seconds}s afk, ${afk.percent.toFixed(0)}%)` : ""}`}
                    sub={
                        <>
                            <span>{formatClock(sessionTime)} session</span>
                            <span>{testNumber} {testNumber === 1 ? "test" : "tests"} this session</span>
                        </>
                    }
                />
                {flags.length > 0 && (
                    <SecondaryStat
                        label="other"
                        value={flags.map((flag) => <span key={flag} className="block">{flag}</span>)}
                        valueClassName={cn("text-sm sm:text-base font-normal", invalid ? "text-destructive" : "text-foreground")}
                    />
                )}
            </div>

            <div className="flex flex-col items-center gap-4">
                <div className="flex items-center" role="group" aria-label="result actions">
                    <ActionButton label="next test" shortcut={nextShortcut} onClick={onNext}>
                        <ChevronRight strokeWidth={1.5} />
                    </ActionButton>
                    <ActionButton label="repeat test" onClick={onRepeat}>
                        <Repeat strokeWidth={1.5} />
                    </ActionButton>
                    <ActionButton label="copy result" onClick={copyResult}>
                        <Copy strokeWidth={1.5} />
                    </ActionButton>
                </div>
                <SaveMessage status={status} invalidLabel={invalidLabel} onRetry={retry} />
            </div>
        </section>
    );
}
