"use client";

import { useMemo, useState } from "react";
import { State } from "@/hooks/useEngine";
import LineNumbers from "./LineNumbers";
import TypingOverlay from "./TypingOverlay";
import useLineWindow, { VISIBLE_LINES } from "@/hooks/useLineWindow";

import SyntaxHighlighter from "react-syntax-highlighter";
import { atomOneDark } from "react-syntax-highlighter/dist/esm/styles/hljs";
import type { Theme } from "../Footer/ThemeSelector";
import type { CaretStyleOption, SmoothCaretOption } from "@/lib/settings/schema";
import { motion, AnimatePresence } from "framer-motion";

interface TypingAreaProps {
    code: string;
    typed: string;
    language: string;
    state: State;
    bracketPairs?: Map<number, number>;
    autoCompleteBrackets?: boolean;
    theme?: Theme;
    caretStyle?: CaretStyleOption;
    smoothCaret?: SmoothCaretOption;
    blindMode?: boolean;
    fontSize?: number;
    showLineNumbers?: boolean;
    onType: (characters: string) => void;
    onBackspace: () => void;
}

// A placeholder character lets software keyboards delete from an otherwise empty input.
const INPUT_MARKER = "\u200b";

export default function CodeTypingArea({
    code,
    typed,
    language,
    state,
    bracketPairs,
    autoCompleteBrackets,
    theme = atomOneDark,
    caretStyle = "line",
    smoothCaret = "medium",
    blindMode = false,
    fontSize,
    showLineNumbers = true,
    onType,
    onBackspace,
}: TypingAreaProps) {
    const { windowStart, visibleCode, charOffset } = useLineWindow(code, typed);
    const [focused, setFocused] = useState(false);

    function readInput(field: HTMLTextAreaElement) {
        const value = field.value;
        field.value = INPUT_MARKER;
        field.setSelectionRange(1, 1);
        if (value === "") onBackspace();
        else if (value !== INPUT_MARKER) onType(value.replace(INPUT_MARKER, ""));
    }

    // get rid of the bold and italic styles that mess up the overlay
    const fixedSyntaxStyle = useMemo(
        () =>
            Object.fromEntries(
                Object.entries(theme).map(([key, value]) => [
                    key,
                    { ...value, fontWeight: "normal", fontStyle: "normal" },
                ]),
            ),
        [theme],
    );

    return (
        <AnimatePresence>
            <div
                data-typing-area
                style={fontSize !== undefined ? { fontSize: `min(${fontSize}rem, 6.5vw)`, lineHeight: 1.5 } : undefined}
                className={`relative rounded-md outline-none focus:outline-none focus-visible:outline-none focus:ring-0 focus-visible:ring-0 focus-within:outline-none focus-within:ring-0 font-mono w-full ${fontSize === undefined ? "text-base sm:text-lg md:text-xl lg:text-2xl xl:text-3xl" : ""}`}
            >
                <div
                    className={`flex overflow-x-auto pr-2 pb-3 sm:pr-3 md:pr-4 md:pb-4 w-full transition-[filter,opacity] duration-150 ${state !== "finish" && !focused ? "blur-[3px] opacity-50" : ""}`}
                >
                    {showLineNumbers && (
                        <LineNumbers
                            lineCount={VISIBLE_LINES}
                            startFrom={windowStart + 1}
                            className="mr-2 sm:mr-3 md:mr-4"
                        />
                    )}
                    <motion.div
                        className="relative flex flex-1"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15 }}
                    >
                        {/* Characters */}
                        <SyntaxHighlighter
                            language={language}
                            style={fixedSyntaxStyle}
                            lineNumberStyle={{ color: "#71717b" }}
                            customStyle={{
                                background: "transparent",
                                padding: "0rem",
                                margin: "0rem",
                                inset: "0",
                                overflow: "visible", // stops the scrollbar from cutting off stuff when too big
                            }}
                        >
                            {visibleCode}
                        </SyntaxHighlighter>
                        {/* overlay receives full code/typed so bracket indices stay valid */}
                        <TypingOverlay
                            code={code}
                            typed={typed}
                            state={state}
                            charOffset={charOffset}
                            visibleLength={visibleCode.length}
                            bracketPairs={bracketPairs}
                            autoCompleteBrackets={autoCompleteBrackets}
                            focused={focused}
                            caretStyle={caretStyle}
                            smoothCaret={smoothCaret}
                            blindMode={blindMode}
                        />
                    </motion.div>
                </div>
                <textarea
                    aria-label="type the displayed code"
                    defaultValue={INPUT_MARKER}
                    className="absolute inset-x-0 top-0 h-[calc(100%_-_0.75rem)] w-full resize-none opacity-0 outline-none ring-0 focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0"
                    autoCapitalize="off"
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    onFocus={({ currentTarget }) => {
                        currentTarget.setSelectionRange(1, 1);
                        setFocused(true);
                    }}
                    onBlur={({ currentTarget }) => {
                        currentTarget.value = INPUT_MARKER;
                        setFocused(false);
                    }}
                    onChange={({ currentTarget, nativeEvent }) => {
                        if (!(nativeEvent as InputEvent).isComposing) readInput(currentTarget);
                    }}
                    onKeyDown={(event) => {
                        if (event.key !== "Backspace" || event.nativeEvent.isComposing) return;
                        event.preventDefault();
                        onBackspace();
                    }}
                    onCompositionEnd={({ currentTarget }) => readInput(currentTarget)}
                    onPaste={(event) => event.preventDefault()}
                    onDrop={(event) => event.preventDefault()}
                />
                {state !== "finish" && !focused && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        <p className="text-sm sm:text-base text-foreground">
                            <span className="sm:hidden">tap here to start typing</span>
                            <span className="hidden sm:inline">click here or press any key to focus</span>
                        </p>
                    </div>
                )}
            </div>
        </AnimatePresence>
    );
}
