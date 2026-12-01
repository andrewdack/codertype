import { Fragment } from "react";
import { cn } from "@/lib/utils";
import Caret from "./Caret";
import { State } from "@/hooks/useEngine";
import type { CaretStyleOption, SmoothCaretOption } from "@/lib/settings/schema";

interface TypingOverlayProps {
    code: string;
    typed: string;
    state: State;
    charOffset?: number;    // where the visible window starts in the full code
    visibleLength?: number; // how many chars of code to render
    bracketPairs?: Map<number, number>;
    autoCompleteBrackets?: boolean;
    focused?: boolean;
    caretStyle?: CaretStyleOption;
    smoothCaret?: SmoothCaretOption;
    blindMode?: boolean;
}

export default function TypingOverlay({
    code,
    typed,
    state,
    charOffset = 0,
    visibleLength,
    bracketPairs = new Map(),
    autoCompleteBrackets = true,
    focused = true,
    caretStyle = "line",
    smoothCaret = "medium",
    blindMode = false,
}: TypingOverlayProps) {
    const endOffset = visibleLength !== undefined ? charOffset + visibleLength : code.length;
    const chars = code.split("").slice(charOffset, endOffset);

    // Use full-code indices so pairs can span the visible window.
    const isAutoCompletedClosing = (fullIndex: number): boolean => {
        if (!autoCompleteBrackets) return false;
        for (const [opening, closing] of bracketPairs.entries()) {
            if (closing === fullIndex) {
                return typed[opening] === code[opening];
            }
        }
        return false;
    };

    return (
        <pre aria-hidden="true" className="absolute inset-0 m-0">
            <code>
                {chars.map((char, i) => {
                    const fullIndex = i + charOffset;
                    const isCursor = fullIndex === typed.length;
                    const isTyped = fullIndex < typed.length;
                    const isCorrect = isTyped && typed[fullIndex] === char;
                    const isIncorrect = isTyped && !isCorrect;
                    const isNewline = char === "\n";
                    const isAutoClosed = !isTyped && isAutoCompletedClosing(fullIndex);

                    return (
                        <Fragment key={fullIndex}>
                            {isCursor && (
                                <Caret
                                    blinking={state !== "run"}
                                    visible={focused}
                                    style={caretStyle}
                                    smooth={smoothCaret}
                                />
                            )}
                            {isNewline ? (
                                // newline UI
                                <span
                                    className={
                                        isIncorrect && !blindMode
                                            ? "text-red-400"
                                            : "text-transparent"
                                    }
                                >
                                    {isTyped && "↵"}
                                    {"\n"}
                                </span>
                            ) : (
                                // normal char UI
                                <span
                                    className={cn(
                                        "text-slate-700 opacity-75",
                                        (isCorrect || (isIncorrect && blindMode)) &&
                                            "text-transparent",
                                        isIncorrect && !blindMode &&
                                            "bg-red-500/30 text-transparent",
                                        isAutoClosed &&
                                            "text-transparent",
                                    )}
                                >
                                    {char}
                                </span>
                            )}
                        </Fragment>
                    );
                })}
                {typed.length >= code.length && (
                    <Caret visible={focused} style={caretStyle} smooth={smoothCaret} />
                )}
            </code>
        </pre>
    );
}
