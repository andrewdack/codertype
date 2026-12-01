"use client";

import { PageHeader, PageShell, Section } from "@/components/ui/page-shell";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { Toggle } from "@/components/ui/toggle";
import { Button } from "@/components/ui/button";
import { LABELS, LANGUAGES } from "@/lib/languages";
import {
    LENGTH_OPTIONS,
    MODE_OPTIONS,
    THEME_NAMES,
    TIME_OPTIONS,
    useSettings,
} from "@/lib/settings";

const LANGUAGE_OPTIONS = LANGUAGES.map((value) => ({ value, label: LABELS[value] }));
const THEME_OPTIONS = THEME_NAMES.map((value) => ({ value, label: value }));

function SettingRow({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
    return (
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
            <div className="flex flex-col gap-1">
                <span className="text-sm text-foreground">{title}</span>
                <span className="text-xs text-muted-foreground">{description}</span>
            </div>
            {children}
        </div>
    );
}

export default function SettingsPage() {
    const { settings, set, reset } = useSettings();

    return (
        <PageShell>
            <PageHeader
                title="settings"
                subtitle="saved in this browser"
                actions={<Button variant="ghost" size="inline" onClick={() => reset()}>reset to defaults</Button>}
            />

            <Section title="test" id="test">
                <SettingRow title="language" description="snippet language for new tests">
                    <Select label="language" options={LANGUAGE_OPTIONS} value={settings.language} onChange={(value) => set("language", value)} />
                </SettingRow>
                <SettingRow title="mode" description="end the test after a time limit or a snippet length">
                    <SegmentedControl
                        label="mode"
                        options={MODE_OPTIONS.map((value) => ({ value, label: value }))}
                        value={settings.mode}
                        onChange={(value) => set("mode", value)}
                    />
                </SettingRow>
                <SettingRow title="time" description="seconds per timed test">
                    <SegmentedControl
                        label="time"
                        options={TIME_OPTIONS.map((value) => ({ value, label: value }))}
                        value={settings.time}
                        onChange={(value) => set("time", value)}
                    />
                </SettingRow>
                <SettingRow title="length" description="snippet size for length tests">
                    <SegmentedControl
                        label="length"
                        options={LENGTH_OPTIONS.map((value) => ({ value, label: value }))}
                        value={settings.length}
                        onChange={(value) => set("length", value)}
                    />
                </SettingRow>
                <SettingRow title="autocomplete brackets" description="insert the closing bracket when you type an opening one">
                    <Toggle
                        aria-label="autocomplete brackets"
                        checked={settings.autoCompleteBrackets}
                        onCheckedChange={(checked) => set("autoCompleteBrackets", checked)}
                    />
                </SettingRow>
            </Section>

            <Section title="appearance" id="appearance">
                <SettingRow title="syntax theme" description="colors for the code you type">
                    <Select label="syntax theme" options={THEME_OPTIONS} value={settings.theme} onChange={(value) => set("theme", value)} />
                </SettingRow>
            </Section>
        </PageShell>
    );
}
