"use client";

import { useEffect, useState } from "react";
import Timer from "@/components/TypingArea/Timer";
import RestartButton from "@/components/TypingArea/RestartButton";
import FinishButton from "@/components/TypingArea/FinishButton";
import NextButton from "@/components/TypingArea/NextButton";
import Footer from "@/components/Footer/Footer";
import Results from "@/components/TypingArea/Results/Results";
import CodeTypingArea from "@/components/TypingArea/CodeTypingArea";
import LanguageSelectorButton from "@/components/TypingArea/LanguageSelector";
import useEngine, { TimerMode } from "@/hooks/useEngine";
import { LANGUAGES, Language, Length } from "@/lib/snippets";
import { DEFAULT_THEME, THEMES } from "@/components/Footer/ThemeSelector";
import { AnimatePresence, motion } from "framer-motion";
import TypingSettingsSelector, { TypingSettings } from "@/components/TypingSettingsSelector";

import * as stats from "@/utils/stats";

const DEFAULT_PREFERENCES = {
    language: "python" as Language,
    theme: DEFAULT_THEME.name,
    settings: { type: "time", time: 30, length: "medium" } as TypingSettings,
    autoCompleteBrackets: true,
};
const PREFERENCES_KEY = "codertype:preferences";

export default function Home() {
    const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
    const [restartCount, setRestartCount] = useState(0);
    const { language: selectedLanguage, settings, autoCompleteBrackets } = preferences;
    const selectedTheme = THEMES.find(({ name }) => name === preferences.theme) ?? DEFAULT_THEME;

    useEffect(() => {
        try {
            const stored = localStorage.getItem(PREFERENCES_KEY);
            if (!stored) return;
            const { language, theme, settings, autoCompleteBrackets } = JSON.parse(stored);
            if (!LANGUAGES.includes(language) || !THEMES.some(({ name }) => name === theme)
                || !["time", "length"].includes(settings?.type)
                || ![15, 30, 60, 120, "inf"].includes(settings?.time)
                || !["short", "medium", "long"].includes(settings?.length)
                || typeof autoCompleteBrackets !== "boolean") return;
            // eslint-disable-next-line react-hooks/set-state-in-effect -- local preferences are available after hydration
            setPreferences({ language, theme, settings, autoCompleteBrackets });
        } catch {
            // Defaults remain available if storage cannot be read.
        }
    }, []);

    function updatePreferences(changes: Partial<typeof DEFAULT_PREFERENCES>) {
        const next = { ...preferences, ...changes };
        setPreferences(next);
        try {
            localStorage.setItem(PREFERENCES_KEY, JSON.stringify(next));
        } catch {
            // Keep the selected preferences for this visit.
        }
    }

    const timerMode: TimerMode =
        settings.type === "length" || settings.time === "inf" ? "stopwatch" : "countdown";
    const countdownSeconds =
        settings.type === "time" && settings.time !== "inf" ? settings.time : 30;
    const lengthFilter: Length | undefined =
        settings.type === "length" ? settings.length : undefined;

    const {
        state,
        words,
        timerValue,
        typed,
        errors,
        totalTyped,
        restart,
        finish,
        snippet,
        bracketPairs,
        typeCharacters,
        backspace,
        durationMilliseconds,
        wpmHistory
    } = useEngine(selectedLanguage, timerMode, countdownSeconds, lengthFilter, autoCompleteBrackets);

    const accuracyPercent = stats.calculateAccuracyPercentage(errors, totalTyped);

    const rawwpm = stats.calculateRawWPM(totalTyped, durationMilliseconds);
    const adjwpm = accuracyPercent < 50 ? 0 : stats.calculateAdjustedWPM(rawwpm, accuracyPercent);

    function handleRestart() {
        restart();
        setRestartCount((c) => c + 1);
    }

    const isFinished = state === "finish";

    return (
        <>
            <main className="flex flex-col flex-1 items-center gap-3 sm:gap-4 px-4 sm:px-6 md:px-8 py-4 sm:py-8 w-full max-w-360 mx-auto">
                <TypingSettingsSelector
                    settings={settings}
                    onSettingsChange={(settings) => updatePreferences({ settings })}
                    visible={state === "start"}
                />
                {state === "start" && (
                    <label className="flex items-center gap-2 text-xs text-muted-foreground">
                        <input
                            type="checkbox"
                            checked={autoCompleteBrackets}
                            onChange={(event) => updatePreferences({ autoCompleteBrackets: event.target.checked })}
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
                                        <Timer
                                            value={timerValue}
                                            mode={timerMode}
                                            isVisible={state === "run"}
                                        />
                                        <div className="flex justify-center">
                                            <LanguageSelectorButton
                                                visible={state !== "run"}
                                                snippetId={snippet.id}
                                                selectedLanguage={selectedLanguage}
                                                onSelectLanguage={(language) => updatePreferences({ language })}
                                            />
                                        </div>
                                    </div>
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
                                            />
                                        </motion.div>
                                    </AnimatePresence>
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
                                    state={state}
                                    errors={errors}
                                    accuracyPercentage={parseFloat(accuracyPercent.toFixed(2))}
                                    rawwpm={parseFloat(rawwpm.toFixed(2))}
                                    adjwpm={parseFloat(adjwpm.toFixed(2))}
                                    total={totalTyped}
                                    durationMilliseconds={durationMilliseconds}
                                    settings={settings}
                                    language={selectedLanguage}
                                    wpmHistory={wpmHistory}
                                />
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                <div className="flex items-center">
                    <AnimatePresence>
                        {isFinished && (
                            <NextButton key="next" onNext={handleRestart} />
                        )}
                    </AnimatePresence>
                    <AnimatePresence mode="wait">
                        <RestartButton key={restartCount} onRestart={handleRestart} />
                    </AnimatePresence>
                    <AnimatePresence>
                        {settings.type === "time" && settings.time === "inf" && state === "run" && (
                            <FinishButton key="finish" onFinish={finish} />
                        )}
                    </AnimatePresence>
                </div>
            </main>
            <Footer
                selectedThemeName={selectedTheme.name}
                onSelectTheme={(theme) => updatePreferences({ theme })}
            />
        </>
    );
}
