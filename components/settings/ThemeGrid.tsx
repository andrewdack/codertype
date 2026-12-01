"use client";

import { useMemo } from "react";
import SyntaxHighlighter from "react-syntax-highlighter";
import { THEMES, getTheme, type Theme } from "@/components/Footer/ThemeSelector";
import type { ThemeName } from "@/lib/settings/schema";
import { cn } from "@/lib/utils";

const PREVIEW_CODE = `function debounce(fn, delay = 150) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}`;

function getThemeSwatches(style: Theme): string[] {
    const candidates = [
        style["hljs-keyword"]?.color,
        style["hljs-string"]?.color,
        style["hljs-title"]?.color ?? style["hljs-number"]?.color ?? style["hljs-built_in"]?.color,
    ];
    return candidates.map((color) => (typeof color === "string" ? color : "#8A8A8A"));
}

export function ThemeGrid({
    selectedTheme,
    onSelectTheme,
    showLineNumbers,
}: {
    selectedTheme: ThemeName;
    onSelectTheme: (theme: ThemeName) => void;
    showLineNumbers: boolean;
}) {
    const activeStyle = useMemo(() => {
        const theme = getTheme(selectedTheme).style;
        return Object.fromEntries(
            Object.entries(theme).map(([key, value]) => [
                key,
                { ...value, fontWeight: "normal", fontStyle: "normal" },
            ]),
        );
    }, [selectedTheme]);

    return (
        <div className="flex flex-col gap-4 py-3">
            <div
                role="radiogroup"
                aria-label="syntax theme"
                className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-4"
            >
                {THEMES.map(({ name, style }) => {
                    const active = name === selectedTheme;
                    const swatches = getThemeSwatches(style);
                    return (
                        <button
                            key={name}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => onSelectTheme(name)}
                            className={cn(
                                "flex items-center justify-between gap-2 rounded-lg border bg-card px-3 py-2.5 text-left text-xs transition-colors",
                                active
                                    ? "border-vscode-blue text-vscode-blue"
                                    : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
                            )}
                        >
                            <span className="truncate">{name}</span>
                            <span className="flex shrink-0 items-center gap-1" aria-hidden>
                                {swatches.map((color, idx) => (
                                    <span
                                        key={idx}
                                        className="size-2.5 rounded-full"
                                        style={{ backgroundColor: color }}
                                    />
                                ))}
                            </span>
                        </button>
                    );
                })}
            </div>

            <div className="overflow-x-auto rounded-lg border border-border/60 bg-card p-4">
                <p className="mb-2 text-xs text-muted-foreground">preview ({selectedTheme})</p>
                <div className="flex font-mono text-xs sm:text-sm">
                    {showLineNumbers && (
                        <div aria-hidden className="mr-4 select-none tabular-nums text-muted-foreground">
                            {PREVIEW_CODE.split("\n").map((_, idx) => (
                                <div key={idx}>{idx + 1}</div>
                            ))}
                        </div>
                    )}
                    <SyntaxHighlighter
                        language="javascript"
                        style={activeStyle}
                        customStyle={{
                            background: "transparent",
                            padding: 0,
                            margin: 0,
                            overflow: "visible",
                        }}
                    >
                        {PREVIEW_CODE}
                    </SyntaxHighlighter>
                </div>
            </div>
        </div>
    );
}
