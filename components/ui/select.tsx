"use client";

import { Select as SelectPrimitive } from "radix-ui";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type SelectOption<T extends string> = { value: T; label: React.ReactNode };

/** Dropdown for long option lists (use SegmentedControl for ≤ 5 options). */
export function Select<T extends string>({
    options,
    value,
    onChange,
    label,
    placeholder,
    className,
}: {
    options: readonly SelectOption<T>[];
    value: T | undefined;
    onChange: (value: T) => void;
    label: string;
    placeholder?: string;
    className?: string;
}) {
    return (
        <SelectPrimitive.Root value={value} onValueChange={(next) => onChange(next as T)}>
            <SelectPrimitive.Trigger
                aria-label={label}
                className={cn(
                    "inline-flex min-w-40 items-center justify-between gap-2 rounded-md bg-card px-3 py-1.5 text-sm text-foreground hover:bg-muted data-[placeholder]:text-muted-foreground",
                    className,
                )}
            >
                <SelectPrimitive.Value placeholder={placeholder} />
                <SelectPrimitive.Icon>
                    <ChevronDown className="size-4 text-muted-foreground" strokeWidth={1.5} />
                </SelectPrimitive.Icon>
            </SelectPrimitive.Trigger>
            <SelectPrimitive.Portal>
                <SelectPrimitive.Content
                    position="popper"
                    sideOffset={4}
                    className="z-50 max-h-[60vh] min-w-(--radix-select-trigger-width) overflow-hidden rounded-lg border border-border bg-background font-mono text-sm shadow-2xl"
                >
                    <SelectPrimitive.Viewport className="py-1">
                        {options.map((option) => (
                            <SelectPrimitive.Item
                                key={option.value}
                                value={option.value}
                                className="flex cursor-pointer items-center justify-between gap-3 px-4 py-2 text-muted-foreground outline-none data-[highlighted]:text-foreground data-[state=checked]:text-vscode-blue"
                            >
                                <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                                <SelectPrimitive.ItemIndicator>
                                    <Check className="size-4" strokeWidth={1.5} />
                                </SelectPrimitive.ItemIndicator>
                            </SelectPrimitive.Item>
                        ))}
                    </SelectPrimitive.Viewport>
                </SelectPrimitive.Content>
            </SelectPrimitive.Portal>
        </SelectPrimitive.Root>
    );
}
