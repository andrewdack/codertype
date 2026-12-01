"use client";

import { ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function SettingsSection({
    id,
    title,
    open,
    onToggle,
    danger = false,
    children,
}: {
    id: string;
    title: string;
    open: boolean;
    onToggle: () => void;
    danger?: boolean;
    children: React.ReactNode;
}) {
    const headingId = `${id}-heading`;
    const panelId = `${id}-panel`;

    return (
        <section
            id={id}
            aria-labelledby={headingId}
            className="flex w-full scroll-mt-20 flex-col gap-2"
        >
            <button
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={onToggle}
                className={cn(
                    "group flex w-full items-center gap-2 rounded py-1 text-left transition-colors",
                    danger
                        ? "text-destructive hover:text-destructive/90"
                        : "text-muted-foreground hover:text-foreground",
                )}
            >
                {open ? (
                    <ChevronDown className="size-5 shrink-0" strokeWidth={1.5} aria-hidden />
                ) : (
                    <ChevronRight className="size-5 shrink-0" strokeWidth={1.5} aria-hidden />
                )}
                <h2 id={headingId} className="text-xl font-semibold tracking-tight">
                    {title}
                </h2>
            </button>

            {open && (
                <div id={panelId} className="flex flex-col divide-y divide-border/50 pl-1 sm:pl-7">
                    {children}
                </div>
            )}
        </section>
    );
}
