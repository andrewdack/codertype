"use client";

import { Fragment } from "react";
import { Kbd } from "@/components/ui/kbd";
import { useSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";

/** Monkeytype-style key tips under the test. Hidden on touch-sized screens. */
export default function ShortcutHints({ hidden = false, finished = false }: { hidden?: boolean; finished?: boolean }) {
    const { settings, hydrated } = useSettings();
    const quickRestart = settings.quickRestart;

    const restartKeys = finished
        ? [quickRestart === "off" ? "enter" : quickRestart]
        : quickRestart === "off" ? ["tab", "enter"] : [quickRestart];
    const paletteKeys = quickRestart === "esc" ? [["ctrl", "shift", "p"]] : [["esc"], ["ctrl", "shift", "p"]];

    return (
        <div
            aria-hidden={hidden || undefined}
            className={cn(
                "hidden sm:flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground transition-opacity duration-150",
                (hidden || !hydrated) && "opacity-0",
            )}
        >
            <p className="flex items-center gap-1.5">
                {restartKeys.map((key, i) => (
                    <Fragment key={key}>
                        {i > 0 && <span>+</span>}
                        <Kbd>{key}</Kbd>
                    </Fragment>
                ))}
                <span>– {finished ? "next test" : "restart test"}</span>
            </p>
            <p className="flex items-center gap-1.5">
                {paletteKeys.map((combo, i) => (
                    <Fragment key={combo.join("+")}>
                        {i > 0 && <span>or</span>}
                        {combo.map((key, j) => (
                            <Fragment key={key}>
                                {j > 0 && <span>+</span>}
                                <Kbd>{key}</Kbd>
                            </Fragment>
                        ))}
                    </Fragment>
                ))}
                <span>– command palette</span>
            </p>
        </div>
    );
}
