"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

/** bg-card rounded container for a row of PillOptions. Animates width changes. */
export function PillGroup({
    label,
    className,
    children,
}: {
    /** Accessible name for the group, e.g. "test length". */
    label?: string;
    className?: string;
    children: React.ReactNode;
}) {
    return (
        <motion.div
            layout
            role="group"
            aria-label={label}
            className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-card px-3 py-1.5 text-sm text-muted-foreground", className)}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
        >
            {children}
        </motion.div>
    );
}

/** Toggle button inside a PillGroup. Active = accent text, never a fill. */
export function PillOption({
    active,
    className,
    ...props
}: Omit<React.ComponentProps<"button">, "type"> & { active: boolean }) {
    return (
        <button
            type="button"
            aria-pressed={active}
            className={cn(
                "rounded px-2 py-0.5 transition-colors",
                active ? "text-vscode-blue" : "hover:text-foreground",
                className,
            )}
            {...props}
        />
    );
}

export type SegmentedOption<T> = { value: T; label: React.ReactNode; title?: string };

/** Single-select pill row. `options` order is render order. */
export function SegmentedControl<T extends string | number | boolean | null>({
    options,
    value,
    onChange,
    label,
    className,
}: {
    options: readonly SegmentedOption<T>[];
    value: T;
    onChange: (value: T) => void;
    label: string;
    className?: string;
}) {
    return (
        <PillGroup label={label} className={className}>
            {options.map((option) => (
                <PillOption
                    key={String(option.value)}
                    active={option.value === value}
                    title={option.title}
                    onClick={() => onChange(option.value)}
                >
                    {option.label}
                </PillOption>
            ))}
        </PillGroup>
    );
}
