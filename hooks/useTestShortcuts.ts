"use client";

import { useEffect, useRef } from "react";
import type { QuickRestartOption } from "@/lib/settings/schema";

export const COMMAND_EVENT = "codertype:command";
export type TestCommand = "restart" | "repeat";

/** Lets the command palette drive the test page. */
export function dispatchTestCommand(command: TestCommand) {
    window.dispatchEvent(new CustomEvent<TestCommand>(COMMAND_EVENT, { detail: command }));
}

const QUICK_RESTART_KEYS: Record<Exclude<QuickRestartOption, "off">, string> = { tab: "Tab", esc: "Escape" };

function nothingFocused() {
    const active = document.activeElement;
    return !active || active === document.body;
}

function typingAreaFocused() {
    return document.activeElement?.closest("[data-typing-area]") != null;
}

/** A pill or other button keeps focus after a click; typing should still reach the code. */
function buttonFocused() {
    return document.activeElement instanceof HTMLButtonElement;
}

/**
 * Keyboard flow for the typing page: quick restart (tab/esc), enter for the
 * next test on results, any key refocuses the code, caps lock detection.
 */
export function useTestShortcuts({ quickRestart, finished, onRestart, onRepeat, onCapsLock }: {
    quickRestart: QuickRestartOption;
    finished: boolean;
    onRestart: () => void;
    onRepeat: () => void;
    onCapsLock: (on: boolean) => void;
}) {
    const handlers = useRef({ onRestart, onRepeat, onCapsLock });
    useEffect(() => {
        handlers.current = { onRestart, onRepeat, onCapsLock };
    });

    useEffect(() => {
        const restartKey = quickRestart === "off" ? null : QUICK_RESTART_KEYS[quickRestart];

        function handleKeyDown(event: KeyboardEvent) {
            if (typeof event.getModifierState === "function") {
                handlers.current.onCapsLock(event.getModifierState("CapsLock"));
            }
            if (event.defaultPrevented || document.querySelector('[role="dialog"]')) return;
            const modified = event.metaKey || event.ctrlKey || event.altKey;

            // Tab only restarts from the test itself, so it still moves focus between controls.
            const restartAllowed = restartKey !== "Tab" || nothingFocused() || typingAreaFocused();
            if (restartKey && event.key === restartKey && !modified && !event.shiftKey && restartAllowed) {
                event.preventDefault();
                handlers.current.onRestart();
                return;
            }
            if (finished && event.key === "Enter" && !modified && nothingFocused()) {
                event.preventDefault();
                handlers.current.onRestart();
                return;
            }
            // Any printable key refocuses the code; the key itself still lands in the textarea.
            const printable = event.key.length === 1 || event.key === "Enter";
            const fromButton = buttonFocused() && event.key.length === 1 && event.key !== " ";
            if (!finished && !modified && printable && (nothingFocused() || fromButton)) {
                document.querySelector<HTMLTextAreaElement>("[data-typing-area] textarea")?.focus();
            }
        }
        function handleKeyUp(event: KeyboardEvent) {
            if (typeof event.getModifierState === "function") {
                handlers.current.onCapsLock(event.getModifierState("CapsLock"));
            }
        }
        function handleCommand(event: Event) {
            const command = (event as CustomEvent<TestCommand>).detail;
            if (command === "restart") handlers.current.onRestart();
            if (command === "repeat") handlers.current.onRepeat();
        }

        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("keyup", handleKeyUp);
        window.addEventListener(COMMAND_EVENT, handleCommand);
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("keyup", handleKeyUp);
            window.removeEventListener(COMMAND_EVENT, handleCommand);
        };
    }, [quickRestart, finished]);
}
