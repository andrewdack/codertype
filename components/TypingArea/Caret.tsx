import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { CaretStyleOption, SmoothCaretOption } from "@/lib/settings/schema";

const SMOOTH_DURATIONS: Record<SmoothCaretOption, number> = {
    off: 0,
    fast: 0.06,
    medium: 0.1,
    slow: 0.18,
};

const CARET_STYLES: Record<Exclude<CaretStyleOption, "off">, string> = {
    line: "w-0.5 h-[1.2em] bg-vscode-blue translate-y-[0.15em]",
    block: "w-[0.62em] h-[1.2em] bg-vscode-blue/40 translate-y-[0.15em] rounded-[1px]",
    outline: "w-[0.62em] h-[1.2em] border border-vscode-blue bg-transparent translate-y-[0.15em] rounded-[1px]",
    underline: "w-[0.62em] h-[2px] bg-vscode-blue translate-y-[1.28em]",
};

export default function Caret({
    blinking = true,
    visible = true,
    style = "line",
    smooth = "medium",
}: {
    blinking?: boolean;
    visible?: boolean;
    style?: CaretStyleOption;
    smooth?: SmoothCaretOption;
}) {
    if (!visible || style === "off") return null;
    const duration = SMOOTH_DURATIONS[smooth];

    return (
        <motion.span
            aria-hidden={true}
            layoutId={smooth === "off" ? undefined : "caret"}
            initial={{ opacity: 1 }}
            animate={{ opacity: blinking ? 0 : 1 }}
            exit={{ opacity: 1 }}
            transition={{
                opacity: blinking
                    ? { repeat: Infinity, duration: 0.8, ease: "easeInOut" }
                    : { duration: 0 },
                layout: { duration, ease: "easeOut" },
            }}
            className={cn("pointer-events-none inline-block absolute", CARET_STYLES[style])}
        />
    );
}
