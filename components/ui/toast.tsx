"use client";

import { useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, CircleAlert, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastVariant = "info" | "success" | "error";
type ToastItem = { id: number; title: string; description?: string; variant: ToastVariant };

const DURATION_MS = 4000;
let toasts: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const EMPTY: ToastItem[] = [];

function emit() {
    for (const listener of listeners) listener();
}

export function dismissToast(id: number) {
    toasts = toasts.filter((item) => item.id !== id);
    emit();
}

function show(variant: ToastVariant, title: string, description?: string) {
    const id = nextId++;
    toasts = [...toasts.slice(-2), { id, title, description, variant }];
    emit();
    window.setTimeout(() => dismissToast(id), DURATION_MS);
    return id;
}

/** Small auto-dismissing notice: toast("copied"), toast.success(...), toast.error(...). Lowercase copy. */
export const toast = Object.assign(
    (title: string, description?: string) => show("info", title, description),
    {
        success: (title: string, description?: string) => show("success", title, description),
        error: (title: string, description?: string) => show("error", title, description),
    },
);

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

const ICONS = { info: Info, success: Check, error: CircleAlert } as const;

/** Mounted once in app/layout.tsx. */
export function Toaster() {
    const items = useSyncExternalStore(subscribe, () => toasts, () => EMPTY);
    return (
        <div aria-live="polite" className="pointer-events-none fixed inset-x-4 top-4 z-[60] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-6">
            <AnimatePresence initial={false}>
                {items.map(({ id, title, description, variant }) => {
                    const Icon = ICONS[variant];
                    return (
                        <motion.div
                            key={id}
                            layout
                            role={variant === "error" ? "alert" : "status"}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.15 }}
                            className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm shadow-2xl sm:w-80"
                        >
                            <Icon
                                aria-hidden
                                strokeWidth={1.5}
                                className={cn("mt-0.5 size-4 shrink-0", variant === "error" ? "text-destructive" : "text-vscode-blue")}
                            />
                            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                <p className="text-foreground">{title}</p>
                                {description && <p className="text-xs text-muted-foreground">{description}</p>}
                            </div>
                            <button
                                type="button"
                                aria-label="dismiss"
                                onClick={() => dismissToast(id)}
                                className="rounded text-muted-foreground transition-colors hover:text-foreground"
                            >
                                <X aria-hidden className="size-4" strokeWidth={1.5} />
                            </button>
                        </motion.div>
                    );
                })}
            </AnimatePresence>
        </div>
    );
}
