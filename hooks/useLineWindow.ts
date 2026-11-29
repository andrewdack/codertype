import { useMemo } from "react";

export const VISIBLE_LINES = 10;
// shift the window when the cursor enters this line of the visible window (1-indexed)
const SCROLL_TRIGGER_LINE = 8;

interface LineWindow {
    windowStart: number; // first visible line index (0-indexed) in the full code
    visibleCode: string; // the slice of code to display
    charOffset: number;  // character index in the full code where visibleCode begins
}

export default function useLineWindow(code: string, typed: string): LineWindow {
    const lines = useMemo(() => code.split("\n"), [code]);
    const totalLines = lines.length;

    // which line (0-indexed) the cursor is on, based on target code position rather than
    // typed content — avoids stalling if user pressed a wrong key at a newline position
    const cursorLine = useMemo(
        () => code.slice(0, typed.length).split("\n").length - 1,
        [code, typed],
    );

    const maxWindowStart = Math.max(0, totalLines - VISIBLE_LINES);
    const windowStart = Math.min(
        Math.max(0, cursorLine - (SCROLL_TRIGGER_LINE - 2)),
        maxWindowStart,
    );

    const { visibleCode, charOffset } = useMemo(() => {
        const endLine = Math.min(windowStart + VISIBLE_LINES, totalLines);
        // chars before windowStart = preceding lines joined by \n, plus the trailing \n
        const charOffset =
            windowStart === 0
                ? 0
                : lines.slice(0, windowStart).join("\n").length + 1;
        const visibleCode = lines.slice(windowStart, endLine).join("\n");
        return { visibleCode, charOffset };
    }, [windowStart, lines, totalLines]);

    return { windowStart, visibleCode, charOffset };
}
