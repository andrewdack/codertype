"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import { Check, Search } from "lucide-react";
import { dispatchTestCommand } from "@/hooks/useTestShortcuts";
import { LABELS, LANGUAGES } from "@/lib/languages";
import { LENGTH_OPTIONS, QUICK_RESTART_OPTIONS, THEME_NAMES, TIME_OPTIONS, useSettings, type Settings } from "@/lib/settings";
import { cn } from "@/lib/utils";

type Command = {
    id: string;
    group: string;
    label: string;
    active?: boolean;
    run: () => void;
    /** Applied while highlighted, reverted if the palette closes without running a command. */
    preview?: () => void;
};

const TOGGLES = [
    ["autoCompleteBrackets", "auto-close brackets"],
    ["blindMode", "blind mode"],
    ["showLiveWpm", "live wpm"],
    ["showLiveAccuracy", "live accuracy"],
    ["showLineNumbers", "line numbers"],
    ["focusMode", "focus mode"],
] as const satisfies readonly (readonly [keyof Settings, string])[];

function matches(command: Command, query: string) {
    const haystack = `${command.group} ${command.label}`.toLowerCase();
    return query.toLowerCase().split(/\s+/).filter(Boolean).every((token) => haystack.includes(token));
}

function isEditable(element: Element | null) {
    if (!element || element.closest("[data-typing-area]")) return false;
    return element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement
        || element instanceof HTMLSelectElement || (element as HTMLElement).isContentEditable;
}

/** esc or ctrl/cmd+shift+p: search every setting and page from the keyboard. */
export default function CommandPalette() {
    const router = useRouter();
    const pathname = usePathname();
    const { settings, set, update } = useSettings();
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [activeIndex, setActiveIndex] = useState(0);
    const [themeBefore, setThemeBefore] = useState(settings.theme);
    const listRef = useRef<HTMLUListElement>(null);
    const quickRestart = settings.quickRestart;

    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent) {
            if (event.defaultPrevented || document.querySelector('[role="dialog"]')) return;
            const combo = (event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === "p";
            const escape = event.key === "Escape" && quickRestart !== "esc" && !event.ctrlKey && !event.metaKey
                && !event.altKey && !event.shiftKey && !isEditable(document.activeElement);
            if (!combo && !escape) return;
            event.preventDefault();
            setThemeBefore(settings.theme);
            setQuery("");
            setActiveIndex(0);
            setOpen(true);
        }
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [quickRestart, settings.theme]);

    const commands = useMemo<Command[]>(() => {
        const onTest = pathname === "/";
        const toTest = (command: "restart" | "repeat") => () => {
            if (onTest) dispatchTestCommand(command);
            else router.push("/");
        };
        return [
            { id: "restart", group: "test", label: "restart test", run: toTest("restart") },
            ...(onTest ? [{ id: "repeat", group: "test", label: "repeat test", run: toTest("repeat") }] : []),
            ...LANGUAGES.map((language) => ({
                id: `language-${language}`,
                group: "language",
                label: LABELS[language],
                active: settings.language === language,
                run: () => set("language", language),
            })),
            ...TIME_OPTIONS.map((time) => ({
                id: `time-${time}`,
                group: "mode",
                label: time === "inf" ? "time infinite" : `time ${time}s`,
                active: settings.mode === "time" && settings.time === time,
                run: () => update({ mode: "time", time }),
            })),
            ...LENGTH_OPTIONS.map((length) => ({
                id: `length-${length}`,
                group: "mode",
                label: `length ${length}`,
                active: settings.mode === "length" && settings.length === length,
                run: () => update({ mode: "length", length }),
            })),
            ...THEME_NAMES.map((theme) => ({
                id: `theme-${theme}`,
                group: "theme",
                label: theme,
                active: themeBefore === theme,
                run: () => set("theme", theme),
                preview: () => set("theme", theme),
            })),
            ...QUICK_RESTART_OPTIONS.map((option) => ({
                id: `quick-restart-${option}`,
                group: "quick restart",
                label: option,
                active: settings.quickRestart === option,
                run: () => set("quickRestart", option),
            })),
            ...TOGGLES.flatMap(([key, label]) => [true, false].map((value) => ({
                id: `${key}-${value}`,
                group: label,
                label: value ? "on" : "off",
                active: settings[key] === value,
                run: () => set(key, value),
            }))),
            ...([
                ["/", "test"],
                ["/leaderboard", "leaderboard"],
                ["/settings", "settings"],
                ["/account", "account"],
                ["/about", "about"],
            ] as const).map(([href, label]) => ({
                id: `go-${href}`,
                group: "go to",
                label,
                active: pathname === href,
                run: () => router.push(href),
            })),
        ];
    }, [pathname, router, set, update, settings, themeBefore]);

    const filtered = useMemo(() => commands.filter((command) => matches(command, query)), [commands, query]);
    const active = filtered[Math.min(activeIndex, filtered.length - 1)];

    function highlight(index: number) {
        setActiveIndex(index);
        const command = filtered[index];
        if (command?.preview) command.preview();
        else if (settings.theme !== themeBefore) set("theme", themeBefore);
        listRef.current?.querySelector(`[data-index="${index}"]`)?.scrollIntoView({ block: "nearest" });
    }

    function close(ran: boolean) {
        if (!ran && settings.theme !== themeBefore) set("theme", themeBefore);
        setOpen(false);
    }

    function runCommand(command: Command | undefined) {
        if (!command) return;
        if (!command.preview && settings.theme !== themeBefore) set("theme", themeBefore);
        command.run();
        close(true);
    }

    function handleInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
        if (!filtered.length) return;
        if (event.key === "ArrowDown" || (event.key === "Tab" && !event.shiftKey)) {
            event.preventDefault();
            highlight((activeIndex + 1) % filtered.length);
        } else if (event.key === "ArrowUp" || (event.key === "Tab" && event.shiftKey)) {
            event.preventDefault();
            highlight((activeIndex - 1 + filtered.length) % filtered.length);
        } else if (event.key === "Enter") {
            event.preventDefault();
            runCommand(active);
        }
    }

    return (
        <Dialog.Root open={open} onOpenChange={(next) => (next ? setOpen(true) : close(false))}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60" />
                <Dialog.Content
                    aria-describedby={undefined}
                    className="fixed left-1/2 top-[12vh] z-50 flex max-h-[70vh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 flex-col overflow-hidden rounded-lg border border-border bg-background shadow-2xl"
                >
                    <Dialog.Title className="sr-only">command palette</Dialog.Title>
                    <div className="flex items-center gap-3 border-b border-border px-4">
                        <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
                        <input
                            value={query}
                            onChange={(event) => {
                                setQuery(event.target.value);
                                setActiveIndex(0);
                            }}
                            onKeyDown={handleInputKeyDown}
                            placeholder="search…"
                            aria-label="search commands"
                            role="combobox"
                            aria-expanded="true"
                            aria-controls="command-palette-list"
                            aria-activedescendant={active ? `command-${active.id}` : undefined}
                            autoComplete="off"
                            spellCheck={false}
                            className="h-12 w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none"
                        />
                    </div>
                    <ul ref={listRef} id="command-palette-list" role="listbox" aria-label="commands" className="overflow-y-auto py-2">
                        {filtered.length === 0 && (
                            <li role="status" className="px-4 py-3 text-sm text-muted-foreground">no matching commands</li>
                        )}
                        {filtered.map((command, index) => (
                            <li
                                key={command.id}
                                id={`command-${command.id}`}
                                data-index={index}
                                role="option"
                                aria-selected={command === active}
                                onMouseMove={() => command !== active && highlight(index)}
                                onClick={() => runCommand(command)}
                                className={cn(
                                    "flex cursor-pointer items-center justify-between gap-3 px-4 py-2 text-sm",
                                    command === active ? "bg-card text-foreground" : "text-muted-foreground",
                                )}
                            >
                                <span className="truncate">
                                    <span className="text-muted-foreground">{command.group} ›</span>{" "}
                                    <span className={cn(command.active && "text-vscode-blue")}>{command.label}</span>
                                </span>
                                {command.active && <Check aria-label="current" className="size-4 shrink-0 text-vscode-blue" strokeWidth={1.5} />}
                            </li>
                        ))}
                    </ul>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
