"use client";

import { useRef, useState } from "react";
import { Check, Copy, Download, RotateCcw, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SettingRow } from "./SettingRow";
import { exportSettingsJson, importSettingsJson, useSettings } from "@/lib/settings";

export function DangerZone({
    showExport,
    showImport,
    showReset,
}: {
    showExport: boolean;
    showImport: boolean;
    showReset: boolean;
}) {
    const { settings, update, reset } = useSettings();
    const [copied, setCopied] = useState(false);
    const [importOpen, setImportOpen] = useState(false);
    const [importText, setImportText] = useState("");
    const [importStatus, setImportStatus] = useState<{ kind: "ok" | "error"; message: string } | null>(null);
    const [confirmReset, setConfirmReset] = useState(false);
    const [resetDone, setResetDone] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    async function handleCopyJson() {
        const json = exportSettingsJson(settings);
        try {
            await navigator.clipboard.writeText(json);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            handleDownloadJson();
        }
    }

    function handleDownloadJson() {
        const json = exportSettingsJson(settings);
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "codertype-settings.json";
        link.click();
        URL.revokeObjectURL(url);
    }

    function applyImportedJson(raw: string) {
        const result = importSettingsJson(raw);
        if (!result.ok) {
            setImportStatus({ kind: "error", message: result.error });
            return;
        }
        update(result.settings);
        setImportStatus({
            kind: "ok",
            message: `imported ${result.importedCount} ${result.importedCount === 1 ? "setting" : "settings"}.`,
        });
        setImportText("");
    }

    function handleFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            const text = typeof reader.result === "string" ? reader.result : "";
            applyImportedJson(text);
        };
        reader.onerror = () => {
            setImportStatus({ kind: "error", message: "couldn’t read that file. try again." });
        };
        reader.readAsText(file);
    }

    function handleConfirmReset() {
        reset();
        setConfirmReset(false);
        setResetDone(true);
        window.setTimeout(() => setResetDone(false), 2500);
    }

    return (
        <>
            {showExport && (
                <SettingRow
                    icon={Download}
                    title="export settings"
                    description="copy or download your current settings as json"
                >
                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="secondary" size="sm" onClick={handleCopyJson}>
                            {copied ? (
                                <>
                                    <Check className="size-4 text-vscode-blue" strokeWidth={1.5} />
                                    copied
                                </>
                            ) : (
                                <>
                                    <Copy className="size-4" strokeWidth={1.5} />
                                    copy json
                                </>
                            )}
                        </Button>
                        <Button variant="secondary" size="sm" onClick={handleDownloadJson}>
                            <Download className="size-4" strokeWidth={1.5} />
                            download
                        </Button>
                    </div>
                </SettingRow>
            )}

            {showImport && (
                <div className="flex flex-col gap-3 py-3">
                    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6">
                        <div className="flex min-w-0 flex-col gap-1">
                            <div className="flex items-center gap-2">
                                <Upload className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden />
                                <span className="text-sm font-medium text-foreground">import settings</span>
                            </div>
                            <p className="text-xs leading-relaxed text-muted-foreground">
                                paste exported json or load a .json file to overwrite your settings
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                    setImportOpen((prev) => !prev);
                                    setImportStatus(null);
                                }}
                            >
                                {importOpen ? "hide editor" : "paste json"}
                            </Button>
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <Upload className="size-4" strokeWidth={1.5} />
                                upload file
                            </Button>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="application/json,.json"
                                className="hidden"
                                aria-label="upload settings json file"
                                onChange={handleFileUpload}
                            />
                        </div>
                    </div>

                    {importOpen && (
                        <div className="flex flex-col gap-2">
                            <textarea
                                aria-label="settings json"
                                rows={5}
                                value={importText}
                                onChange={(e) => setImportText(e.target.value)}
                                placeholder='{"version": 1, "settings": { ... }}'
                                className="w-full rounded-lg bg-card px-4 py-3 font-mono text-xs text-foreground placeholder:text-muted-foreground"
                            />
                            <div className="flex items-center justify-end gap-2">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                        setImportOpen(false);
                                        setImportText("");
                                        setImportStatus(null);
                                    }}
                                >
                                    cancel
                                </Button>
                                <Button
                                    variant="primary"
                                    size="sm"
                                    onClick={() => applyImportedJson(importText)}
                                >
                                    apply json
                                </Button>
                            </div>
                        </div>
                    )}

                    {importStatus && (
                        <p
                            role={importStatus.kind === "error" ? "alert" : "status"}
                            className={
                                importStatus.kind === "error"
                                    ? "text-xs text-destructive"
                                    : "text-xs text-muted-foreground"
                            }
                        >
                            {importStatus.message}
                        </p>
                    )}
                </div>
            )}

            {showReset && (
                <div className="flex flex-col gap-2 py-3">
                    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6">
                        <div className="flex min-w-0 flex-col gap-1">
                            <div className="flex items-center gap-2">
                                <RotateCcw className="size-4 shrink-0 text-destructive" strokeWidth={1.5} aria-hidden />
                                <span className="text-sm font-medium text-foreground">reset settings</span>
                            </div>
                            <p className="text-xs leading-relaxed text-muted-foreground">
                                restore every setting to its default value.{" "}
                                <span className="text-destructive">you can’t undo this.</span>
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                            {confirmReset ? (
                                <>
                                    <Button variant="ghost" size="sm" onClick={() => setConfirmReset(false)}>
                                        cancel
                                    </Button>
                                    <Button variant="destructive" size="sm" onClick={handleConfirmReset}>
                                        confirm reset
                                    </Button>
                                </>
                            ) : (
                                <Button variant="destructive" size="sm" onClick={() => setConfirmReset(true)}>
                                    reset to defaults
                                </Button>
                            )}
                        </div>
                    </div>
                    {resetDone && (
                        <p role="status" className="text-xs text-muted-foreground">
                            settings restored to defaults.
                        </p>
                    )}
                </div>
            )}
        </>
    );
}
