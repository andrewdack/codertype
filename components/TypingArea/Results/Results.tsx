import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { State, WPMpoint } from "@/hooks/useEngine";
import { Language } from "@/lib/snippets";
import { TypingSettings } from "@/components/TypingSettingsSelector";
import { supabase } from "@/lib/supabase/client";
import StatChart from "./StatChart";

interface ResultsProps {
    state: State;
    errors: number;
    accuracyPercentage: number;
    total: number;
    rawwpm: number;
    adjwpm: number;
    durationMilliseconds: number;
    settings: TypingSettings;
    language: Language;
    wpmHistory: WPMpoint[];
    className?: string;
}

function SaveStatus({ wpm, accuracy, language, mode, duration }: {
    wpm: number;
    accuracy: number;
    language: Language;
    mode: string;
    duration: number;
}) {
    const runId = useRef<string>(null);
    const userId = useRef<string>(null);
    const [attempt, setAttempt] = useState(0);
    const [outcome, setOutcome] = useState<{
        attempt: number;
        status: "guest" | "saved" | "failed";
    }>();
    const status = outcome?.attempt === attempt ? outcome.status : "saving";

    useEffect(() => {
        let active = true;
        async function save() {
            try {
                const { data: { session }, error } = await supabase.auth.getSession();
                if (!active) return;
                if (error || (userId.current && userId.current !== session?.user.id)) {
                    throw new Error("Score session unavailable");
                }
                if (!session) {
                    setOutcome({ attempt, status: "guest" });
                    return;
                }
                userId.current = session.user.id;
                runId.current ??= crypto.randomUUID();

                const response = await fetch("/api/py/results", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${session.access_token}`,
                    },
                    body: JSON.stringify({ wpm, accuracy, language, mode, duration, run_id: runId.current }),
                });
                if (!response.ok) throw new Error("Could not save results");
                if (active) setOutcome({ attempt, status: "saved" });
            } catch {
                if (active) setOutcome({ attempt, status: "failed" });
            }
        }
        void save();
        return () => { active = false; };
    }, [attempt, wpm, accuracy, language, mode, duration]);

    return (
        <div className="text-sm text-muted-foreground text-center" role="status">
            {status === "saving" && "saving your result…"}
            {status === "guest" && (
                <>
                    <Link href="/signin" className="text-foreground underline">sign in</Link>
                    {" "}before your next test to save results
                </>
            )}
            {status === "saved" && (
                <>
                    result saved.{" "}
                    <Link href="/account" className="text-foreground underline">view your history</Link>
                </>
            )}
            {status === "failed" && (
                <>
                    couldn’t save your result.{" "}
                    <button className="text-foreground underline" onClick={() => setAttempt((value) => value + 1)}>
                        retry
                    </button>
                </>
            )}
        </div>
    );
}

function MainStat({
    value,
    label,
    suffix = "",
}: {
    value: number;
    label: string;
    suffix?: string;
}) {
    return (
        <div className="flex flex-col gap-2">
            <span className="text-5xl xl:text-6xl font-bold text-vscode-blue leading-none tabular-nums">
                {Math.floor(value)}
                {suffix}
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">
                {value.toFixed(2)}
                {suffix}
            </span>
            <span className="text-xl sm:text-3xl font-bold text-muted-foreground">
                {label}
            </span>
        </div>
    );
}

function SecondaryStat({
    label,
    value,
    sub,
    className,
}: {
    label: string;
    value: string | number;
    sub?: string;
    className?: string;
}) {
    return (
        <div className={`flex flex-col gap-2 ${className ?? ""}`}>
            <span className="text-xs sm:text-sm text-muted-foreground">
                {label}
            </span>
            <span className="text-xl sm:text-3xl font-bold text-vscode-blue leading-none tabular-nums">
                {value}
            </span>
            {sub && (
                <span className="text-xs sm:text-sm text-muted-foreground tabular-nums">
                    {sub}
                </span>
            )}
        </div>
    );
}

export default function Results({
    state,
    errors,
    accuracyPercentage,
    total,
    rawwpm,
    adjwpm,
    durationMilliseconds,
    settings,
    language,
    wpmHistory,
    className,
}: ResultsProps) {
    if (state !== "finish") return null;

    const timeSec = durationMilliseconds / 1000;
    const mode = settings.type === "time"
        ? (settings.time === "inf" ? "infinite" : `${settings.time}s`)
        : settings.length;
    const modeLabel = settings.type === "time" ? `time ${mode}` : mode;

    return (
        <div className="w-full flex flex-col gap-10">
            {/* placeholder for graph*/}
            <div className="w-full bg-card h-60 rounded-md">
                <StatChart statHistory={wpmHistory} />
            </div>
            {/* stats  */}
            <div
                className={`flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8 md:gap-12 w-full ${className ?? ""}`}
            >
                {/* main stats */}
                <div className="flex gap-8 sm:gap-10 md:gap-16 shrink-0">
                    <MainStat value={adjwpm} label="wpm" />
                    <MainStat
                        value={accuracyPercentage}
                        label="acc"
                        suffix="%"
                    />
                </div>
                {/* divider */}
                <div className="h-px sm:h-auto sm:w-px self-stretch bg-border" />
                {/* secondary stats */}
                <div className="flex-1 grid grid-cols-3 gap-y-7">
                    <SecondaryStat
                        label="raw wpm"
                        value={Math.floor(rawwpm)}
                        sub={rawwpm.toFixed(2)}
                    />
                    <SecondaryStat
                        label="characters"
                        value={total}
                        className="text-center"
                    />
                    <SecondaryStat
                        label="errors"
                        value={errors}
                        className="text-right"
                    />
                    <SecondaryStat
                        label="time"
                        value={`${timeSec.toFixed(1)}s`}
                    />
                    <SecondaryStat
                        label="mode"
                        value={modeLabel}
                        className="text-center"
                    />
                    <SecondaryStat
                        label="language"
                        value={language}
                        className="text-right"
                    />
                </div>
            </div>
            <SaveStatus
                wpm={adjwpm}
                accuracy={accuracyPercentage}
                language={language}
                mode={mode}
                duration={timeSec}
            />
        </div>
    );
}
