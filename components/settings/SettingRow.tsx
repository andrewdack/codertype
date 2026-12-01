"use client";

import type { LucideIcon } from "lucide-react";

export function SettingRow({
    icon: Icon,
    title,
    description,
    children,
}: {
    icon?: LucideIcon;
    title: string;
    description: string;
    children: React.ReactNode;
}) {
    return (
        <div className="grid gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6">
            <div className="flex min-w-0 flex-col gap-1">
                <div className="flex items-center gap-2">
                    {Icon && <Icon className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden />}
                    <span className="text-sm font-medium text-foreground">{title}</span>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
            </div>
            <div className="flex shrink-0 items-center sm:justify-end">{children}</div>
        </div>
    );
}
