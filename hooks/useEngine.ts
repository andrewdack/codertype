import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { type Language, type Length, type Snippet, snippetsByLanguage } from "@/lib/snippets";
import { generateBracketPairs } from "@/utils/bracketMatching";
import { calculateAccuracyPercentage, calculateAdjustedWPM, calculateRawWPM } from "@/utils/stats";
import { type ConfidenceModeOption, type StopOnErrorOption } from "@/lib/settings/schema";
import { applyTyping, type Typing } from "@/utils/typing";
import { VISIBLE_LINES } from "./useLineWindow";

export type State = "start" | "run" | "finish";
export type TimerMode = "countdown" | "stopwatch";

export type EngineOptions = {
    stopOnError?: StopOnErrorOption;
    confidenceMode?: ConfidenceModeOption;
    onKeyFeedback?: (feedback: { correct: boolean }) => void;
};

export type WPMpoint = {
    timeMs: number;
    timeSec: number;
    rawWpm: number;
    adjWpm: number;
    burstWpm: number;
    errors: number;
    totalTyped: number;
};

type Run = Typing & {
    config: string;
    snippet: Snippet;
    words: string;
    lastSnippet: Snippet;
    state: State;
    startedAt: number;
    timeMs: number;
    history: WPMpoint[];
    /** True when this run replays the previous run's snippet. */
    repeated: boolean;
};

function newRun(config: string, snippet: Snippet, repeated = false): Run {
    return {
        config, snippet, words: snippet.code, lastSnippet: snippet,
        state: "start", typed: "", totalTyped: 0, totalErrors: 0,
        startedAt: 0, timeMs: 0, history: [], repeated,
    };
}

const noopSubscribe = () => () => {};

/** False during the server render and hydration, true afterwards. */
function useHydrated() {
    return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

function randomSnippet(pool: Snippet[]) {
    return pool[Math.floor(Math.random() * pool.length)] ?? pool[0];
}

function pickSnippet(pool: Snippet[], previous: Snippet) {
    const otherSnippets = pool.filter((snippet) => snippet.id !== previous.id);
    return otherSnippets[Math.floor(Math.random() * otherSnippets.length)] ?? pool[0];
}

function recordProgress(run: Run, timeMs: number): Run {
    const previous = run.history.at(-1);
    const timeSec = Math.floor(timeMs / 1000);
    if (timeSec <= (previous?.timeSec ?? 0)) return run;

    const rawWpm = calculateRawWPM(run.totalTyped, timeMs);
    const accuracy = calculateAccuracyPercentage(run.totalErrors, run.totalTyped);
    const burstTyped = run.totalTyped - (previous?.totalTyped ?? 0);
    const burstErrors = run.totalErrors - (previous?.errors ?? 0);
    const burstWpm = calculateAdjustedWPM(
        calculateRawWPM(burstTyped, timeMs - (previous?.timeMs ?? 0)),
        calculateAccuracyPercentage(burstErrors, burstTyped),
    );

    return {
        ...run,
        timeMs,
        history: [...run.history, {
            timeMs, timeSec, rawWpm, adjWpm: calculateAdjustedWPM(rawWpm, accuracy),
            burstWpm, errors: run.totalErrors, totalTyped: run.totalTyped,
        }],
    };
}

export default function useEngine(
    language: Language,
    timerMode: TimerMode,
    countdownSeconds: number,
    lengthFilter?: Length,
    autoCompleteBrackets = true,
    options?: EngineOptions,
) {
    const stopOnError = options?.stopOnError ?? "off";
    const confidenceMode = options?.confidenceMode ?? "off";
    const onKeyFeedback = options?.onKeyFeedback;
    const hydrated = useHydrated();
    const config = `${language}:${timerMode}:${countdownSeconds}:${lengthFilter ?? ""}:${hydrated}`;
    const modeLimit = timerMode === "countdown" ? countdownSeconds * 1000 : 300_000;
    const continuous = timerMode === "countdown" || !lengthFilter;
    const languagePool = snippetsByLanguage[language];
    const filtered = lengthFilter ? languagePool.filter((s) => s.length === lengthFilter) : languagePool;
    const pool = filtered.length ? filtered : languagePool;
    const [run, setRun] = useState(() => newRun(config, pool[0]));

    // Reset the attempt when the test configuration changes. Server renders and
    // hydration use the first snippet so markup matches; the client picks at random.
    if (run.config !== config) setRun(newRun(config, randomSnippet(pool)));

    const bracketPairs = useMemo(() => generateBracketPairs(run.words), [run.words]);
    const closingPairs = useMemo(
        () => new Map(Array.from(bracketPairs, ([opening, closing]) => [closing, opening])),
        [bracketPairs],
    );

    function restart() {
        setRun(newRun(config, pickSnippet(pool, run.snippet)));
    }

    /** Starts over on the same snippet. */
    function repeat() {
        setRun(newRun(config, run.snippet, true));
    }

    const finish = useCallback(() => {
        const now = performance.now();
        setRun((current) => {
            if (current.state !== "run") return current;
            const timeMs = Math.min(Math.max(now - current.startedAt, 1), modeLimit);
            return { ...recordProgress(current, timeMs), timeMs, state: "finish" };
        });
    }, [modeLimit]);

    useEffect(() => {
        if (run.state !== "run") return;

        const deadline = run.startedAt + modeLimit;
        const endTimer = window.setTimeout(finish, Math.ceil(Math.max(0, deadline - performance.now())));
        const sampleTimer = window.setInterval(() => {
            const now = performance.now();
            setRun((current) => current.state === "run"
                ? recordProgress(current, Math.min(now - current.startedAt, modeLimit))
                : current);
        }, 1000);

        return () => {
            window.clearTimeout(endTimer);
            window.clearInterval(sampleTimer);
        };
    }, [finish, modeLimit, run.startedAt, run.state]);

    function typeCharacters(characters: string) {
        const now = performance.now();
        if (run.state === "run" && now - run.startedAt >= modeLimit) {
            finish();
            return;
        }
        if (run.state !== "finish" && onKeyFeedback) {
            const preview = applyTyping(
                run,
                run.words,
                characters,
                autoCompleteBrackets ? closingPairs : undefined,
                { stopOnError },
            );
            if (preview.totalTyped > run.totalTyped) {
                onKeyFeedback({ correct: preview.totalErrors === run.totalErrors });
            }
        }
        const nextSnippet = continuous ? pickSnippet(languagePool, run.lastSnippet) : null;

        setRun((current) => {
            if (current.state === "finish") return current;
            const typing = applyTyping(
                current,
                current.words,
                characters,
                autoCompleteBrackets ? closingPairs : undefined,
                { stopOnError },
            );
            if (typing.totalTyped === current.totalTyped) return current;
            const startedAt = current.state === "start" ? now : current.startedAt;
            const next: Run = { ...current, ...typing, startedAt, state: "run" };

            if (!continuous && typing.typed.length >= current.words.length) {
                const timeMs = Math.max(now - startedAt, 1);
                return { ...recordProgress(next, timeMs), state: "finish", timeMs };
            }
            const linesRemaining = current.words.slice(typing.typed.length).split("\n").length;
            if (nextSnippet && linesRemaining <= VISIBLE_LINES * 2) {
                next.words += `\n\n${nextSnippet.code}`;
                next.lastSnippet = nextSnippet;
            }
            return next;
        });
    }

    function backspace() {
        if (confidenceMode === "on") return;
        setRun((current) => {
            if (current.state !== "run" || !current.typed) return current;
            const last = current.words[current.typed.length - 1];
            if (last === "\t" || last === "\n") return current;
            return { ...current, typed: current.typed.slice(0, -1) };
        });
    }

    const elapsedSeconds = Math.floor(run.timeMs / 1000);
    const timerValue = timerMode === "countdown" ? Math.max(0, countdownSeconds - elapsedSeconds) : elapsedSeconds;

    return {
        state: run.state,
        words: run.words,
        timerValue,
        timerMode,
        typed: run.typed,
        errors: run.totalErrors,
        durationMilliseconds: run.timeMs,
        totalTyped: run.totalTyped,
        finish,
        restart,
        repeat,
        repeated: run.repeated,
        snippet: run.snippet,
        bracketPairs,
        autoCompleteBrackets,
        wpmHistory: run.history,
        typeCharacters,
        backspace,
    };
}
