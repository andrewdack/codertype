"use client";

import { Tooltip as TooltipPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

/** Mounted once in app/layout.tsx. */
export function TooltipProvider({ children }: { children: React.ReactNode }) {
    return <TooltipPrimitive.Provider delayDuration={300}>{children}</TooltipPrimitive.Provider>;
}

/**
 * Small dark balloon on hover/focus. The child must be a single focusable
 * element that forwards refs (button, next/link). Keep its aria-label too.
 */
export function Tooltip({
    content,
    side = "bottom",
    className,
    children,
}: {
    content: React.ReactNode;
    side?: "top" | "right" | "bottom" | "left";
    className?: string;
    children: React.ReactNode;
}) {
    return (
        <TooltipPrimitive.Root>
            <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
            <TooltipPrimitive.Portal>
                <TooltipPrimitive.Content
                    side={side}
                    sideOffset={6}
                    className={cn(
                        "z-50 rounded-md bg-card px-2 py-1 font-mono text-xs text-foreground shadow-2xl animate-in fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0",
                        className,
                    )}
                >
                    {content}
                </TooltipPrimitive.Content>
            </TooltipPrimitive.Portal>
        </TooltipPrimitive.Root>
    );
}
