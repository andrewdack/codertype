"use client";

import { useCallback, useEffect, useState } from "react";
import Timer from "@/components/TypingArea/Timer";
import RestartButton from "@/components/TypingArea/RestartButton";
import FinishButton from "@/components/TypingArea/FinishButton";
import Results from "@/components/TypingArea/Results/Results";
import CodeTypingArea from "@/components/TypingArea/CodeTypingArea";
import LanguageSelectorButton from "@/components/TypingArea/LanguageSelector";
import useEngine, { TimerMode } from "@/hooks/useEngine";
import { Length } from "@/lib/snippets";
import { getTheme } from "@/components/Footer/ThemeSelector";
import { AnimatePresence, motion } from "framer-motion";
import TypingSettingsSelector, { TypingSettings } from "@/components/TypingSettingsSelector";
import { Toggle } from "@/components/ui/toggle";
import { useSettings } from "@/lib/settings";
import { useReportTestRunning } from "@/lib/test-activity";
import { formatAccuracy, formatWpm } from "@/lib/format";
import { playErrorSound, playKeySound } from "@/lib/sound";
import { useTestShortcuts } from "@/hooks/useTestShortcuts";
import ShortcutHints from "@/components/ShortcutHints";
import { recordTestStart } from "@/lib/supabase/account";

import * as stats from "@/utils/stats";
import { MIN_ACCURACY } from "@/lib/results";

export default function Home() {
    const { settings: preferences, set } = useSettings();
    const [restartCount, setRestartCount] = useState(0);
    const { language: selectedLanguage, autoCompleteBrackets } = preferences;
    const settings: TypingSettings = { type: preferences.mode, time: preferences.time, length: preferences.length };
    const selectedTheme = getTheme(preferences.theme);

    const timerMode: TimerMode =
        settings.type === "length" || settings.time === "inf" ? "stopwatch" : "countdown";
    const countdownSeconds =
        settings.type === "time" && settings.time !== "inf" ? settings.time : 30;
    const lengthFilter: Length | undefined =
        settings.type === "length" ? settings.length : undefined;

    const handleKeyFeedback = useCallback(
        ({ correct }: { correct: boolean }) => {
            if (!correct && preferences.soundOnError) {
                playErrorSound(preferences.soundVolume);
            } else if (preferences.soundOnClick !== "off") {
                playKeySound(preferences.soundOnClick, preferences.soundVolume);
            }
        },
        [preferences.soundOnClick, preferences.soundOnError, preferences.soundVolume],
    );

    const {
        state,
        words,
        timerValue,
        typed,
        errors,
        totalTyped,
        restart,
        repeat,
        repeated,
        finish,
        snippet,
        bracketPairs,
        typeCharacters,
        backspace,
        durationMilliseconds,
        wpmHistory
    } = useEngine(selectedLanguage, timerMode, countdownSeconds, lengthFilter, autoCompleteBrackets, {
        stopOnError: preferences.stopOnError,
        confidenceMode: preferences.confidenceMode,
        onKeyFeedback: handleKeyFeedback,
    });

    const accuracyPercent = stats.calculateAccuracyPercentage(errors, totalTyped);

    const rawwpm = stats.calculateRawWPM(totalTyped, durationMilliseconds);
    const adjwpm = accuracyPercent < MIN_ACCURACY ? 0 : stats.calculateAdjustedWPM(rawwpm, accuracyPercent);

    const handleRestart = useCallback(() => {
        restart();
        setRestartCount((c) => c + 1);
    }, [restart]);

    const handleRepeat = useCallback(() => {
        repeat();
        setRestartCount((c) => c + 1);
    }, [repeat]);

    const isFinished = state === "finish";
    const [capsLock, setCapsLock] = useState(false);

    useTestShortcuts({
        quickRestart: preferences.quickRestart,
        finished: isFinished,
        onRestart: handleRestart,
        onRepeat: handleRepeat,
        onCapsLock: setCapsLock,
    });
    useReportTestRunning(state === "run" && preferences.focusMode);

    useEffect(() => {
        if (state === "run") void recordTestStart();
    }, [state]);

    return (
        <>
            <main className="flex flex-col flex-1 items-center gap-3 sm:gap-4 px-4 sm:px-6 md:px-8 py-4 sm:py-8 w-full max-w-360 mx-auto">
                <h1 className="sr-only">codertype typing test</h1>
                <TypingSettingsSelector visible={state === "start"} />
                {state === "start" && (
                    <label className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Toggle
                            checked={autoCompleteBrackets}
                            onCheckedChange={(checked) => set("autoCompleteBrackets", checked)}
                        />
                        autocomplete brackets
                    </label>
                )}

                {/* typing area and results swap via AnimatePresence */}
                <div className="w-full mt-[10vh]">
                    <AnimatePresence mode="wait">
                        {!isFinished ? (
                            <motion.div
                                key="typing"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.15 }}
                            >
                                <div className="flex flex-col gap-3 sm:gap-4">
                                    <div className="grid grid-cols-3 items-center w-full">
                                        <div className="flex items-baseline gap-4">
                                            <Timer
                                                value={timerValue}
                                                mode={timerMode}
                                                isVisible={state === "run"}
                                            />
                                            {state === "run" && preferences.showLiveWpm && (
                                                <span className="font-mono text-sm sm:text-base tabular-nums text-muted-foreground" aria-label="live wpm">
                                                    {formatWpm(adjwpm)} wpm
                                                </span>
                                            )}
                                            {state === "run" && preferences.showLiveAccuracy && (
                                                <span className="font-mono text-sm sm:text-base tabular-nums text-muted-foreground" aria-label="live accuracy">
                                                    {formatAccuracy(accuracyPercent, 0)}
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex justify-center">
                                            <LanguageSelectorButton
                                                visible={state !== "run"}
                                                snippetId={snippet.id}
                                                selectedLanguage={selectedLanguage}
                                                onSelectLanguage={(language) => set("language", language)}
                                            />
                                        </div>
                                    </div>
                                    <div className="relative">
                                    {capsLock && (
                                        <p
                                            role="status"
                                            className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-md bg-card px-3 py-1.5 text-sm text-vscode-blue shadow-2xl"
                                        >
                                            caps lock
                                        </p>
                                    )}
                                    <AnimatePresence mode="wait">
                                        <motion.div
                                            key={snippet.id}
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            transition={{ duration: 0.15 }}
                                        >
                                            <CodeTypingArea
                                                code={words}
                                                typed={typed}
                                                language={snippet.language}
                                                state={state}
                                                bracketPairs={bracketPairs}
                                                onType={typeCharacters}
                                                onBackspace={backspace}
                                                autoCompleteBrackets={autoCompleteBrackets}
                                                theme={selectedTheme.style}
                                                caretStyle={preferences.caretStyle}
                                                smoothCaret={preferences.smoothCaret}
                                                blindMode={preferences.blindMode}
                                                fontSize={preferences.fontSize}
                                                showLineNumbers={preferences.showLineNumbers}
                                            />
                                        </motion.div>
                                    </AnimatePresence>
                                    </div>
                                </div>
                            </motion.div>
                        ) : (
                            <motion.div
                                key={`results-${restartCount}`}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.15 }}
                            >
                                <Results
                                    errors={errors}
                                    accuracyPercentage={parseFloat(accuracyPercent.toFixed(2))}
                                    rawwpm={parseFloat(rawwpm.toFixed(2))}
                                    adjwpm={parseFloat(adjwpm.toFixed(2))}
                                    total={totalTyped}
                                    durationMilliseconds={durationMilliseconds}
                                    settings={settings}
                                    language={selectedLanguage}
                                    wpmHistory={wpmHistory}
                                    code={words}
                                    typed={typed}
                                    repeated={repeated}
                                    onNext={handleRestart}
                                    onRepeat={handleRepeat}
                                />
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                <div className="flex flex-col items-center gap-3">
                    {!isFinished && (
                        <div className="flex items-center">
                            <AnimatePresence mode="wait">
                                <RestartButton key={restartCount} onRestart={handleRestart} />
                            </AnimatePresence>
                            <AnimatePresence>
                                {settings.type === "time" && settings.time === "inf" && state === "run" && (
                                    <FinishButton key="finish" onFinish={finish} />
                                )}
                            </AnimatePresence>
                        </div>
                    )}
                    <ShortcutHints hidden={state === "run"} finished={isFinished} />
                </div>
            </main>
        </>
    );
}
