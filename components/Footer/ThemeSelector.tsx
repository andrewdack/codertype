"use client";

import { ChevronDown, ChevronUp, Palette } from "lucide-react";
import { useRef, useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { ThemeName } from "@/lib/settings/schema";
import { THEMES } from "@/lib/themes";

interface ThemeSelectorProps {
    selectedThemeName: ThemeName;
    onSelectTheme: (name: ThemeName) => void;
}

export default function ThemeSelector({
    selectedThemeName,
    onSelectTheme,
}: ThemeSelectorProps) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleOutsideClick(e: MouseEvent) {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                setOpen(false);
            }
        }
        document.addEventListener("mousedown", handleOutsideClick);
        return () =>
            document.removeEventListener("mousedown", handleOutsideClick);
    }, []);

    const handleKeyDown = useCallback((e: KeyboardEvent) => {
        if (e.key === "Escape") setOpen(false);
    }, []);

    useEffect(() => {
        if (!open) return;
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [open, handleKeyDown]);

    return (
        <div className="relative" ref={ref}>
            <AnimatePresence>
                {open && (
                    <motion.div
                        className="absolute bottom-full mb-2 right-0 bg-background border border-border rounded-lg w-52 shadow-2xl z-50"
                        initial={{ opacity: 0, scale: 0.95, y: 4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 4 }}
                        transition={{ duration: 0.05, ease: "easeOut" }}
                    >
                        <ul className="py-1">
                            {THEMES.map(({ name }) => {
                                const isSelected = name === selectedThemeName;
                                return (
                                    <li key={name}>
                                        <button
                                            type="button"
                                            aria-pressed={isSelected}
                                            className={`w-full flex items-center px-4 py-2.5 text-left text-sm transition-colors ${
                                                isSelected
                                                    ? "text-vscode-blue"
                                                    : "text-muted-foreground hover:text-foreground"
                                            }`}
                                            onClick={() => {
                                                onSelectTheme(name);
                                                setOpen(false);
                                            }}
                                        >
                                            {name}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </motion.div>
                )}
            </AnimatePresence>
            <button
                type="button"
                aria-label={`syntax theme: ${selectedThemeName}`}
                aria-expanded={open}
                className="inline-flex items-center gap-1 rounded leading-none hover:text-foreground transition-colors"
                onClick={() => setOpen(!open)}
            >
                <Palette strokeWidth={1.5} className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden />
                <span className="hidden sm:inline">{selectedThemeName}</span>
                {open ? (
                    <ChevronDown strokeWidth={1.5} className="w-3 h-3 sm:w-4 sm:h-4" aria-hidden />
                ) : (
                    <ChevronUp strokeWidth={1.5} className="w-3 h-3 sm:w-4 sm:h-4" aria-hidden />
                )}
            </button>
        </div>
    );
}
