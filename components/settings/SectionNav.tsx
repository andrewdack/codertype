"use client";

import { cn } from "@/lib/utils";

export type SectionNavItem = {
    id: string;
    label: string;
    danger?: boolean;
};

export function SectionNav({
    sections,
    activeId,
    onJump,
}: {
    sections: readonly SectionNavItem[];
    activeId: string;
    onJump: (id: string) => void;
}) {
    if (sections.length === 0) return null;

    return (
        <nav
            aria-label="settings sections"
            className="sticky top-0 z-20 -mx-4 border-b border-border/60 bg-background/95 px-4 py-2.5 backdrop-blur-sm sm:-mx-6 sm:px-6 md:-mx-8 md:px-8"
        >
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {sections.map((section) => {
                    const active = section.id === activeId;
                    return (
                        <button
                            key={section.id}
                            type="button"
                            aria-current={active ? "location" : undefined}
                            onClick={() => onJump(section.id)}
                            className={cn(
                                "shrink-0 rounded-md px-3 py-1.5 text-xs transition-colors sm:text-sm",
                                active
                                    ? "bg-card text-vscode-blue"
                                    : section.danger
                                        ? "bg-card/60 text-destructive/80 hover:bg-card hover:text-destructive"
                                        : "bg-card/60 text-muted-foreground hover:bg-card hover:text-foreground",
                            )}
                        >
                            {section.label}
                        </button>
                    );
                })}
            </div>
        </nav>
    );
}
