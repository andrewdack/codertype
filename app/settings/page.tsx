"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
    Activity,
    Braces,
    Code2,
    Eye,
    EyeOff,
    Focus,
    Gauge,
    Hash,
    Keyboard,
    Palette,
    Ruler,
    Search,
    ShieldAlert,
    SlidersHorizontal,
    Sparkles,
    TextCursor,
    Timer,
    Type,
    Volume2,
    VolumeX,
    X,
} from "lucide-react";
import { PageHeader, PageShell } from "@/components/ui/page-shell";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { Toggle } from "@/components/ui/toggle";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/text-field";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { SectionNav, type SectionNavItem } from "@/components/settings/SectionNav";
import { SettingsSection } from "@/components/settings/SettingsSection";
import { SettingRow } from "@/components/settings/SettingRow";
import { ThemeGrid } from "@/components/settings/ThemeGrid";
import { DangerZone } from "@/components/settings/DangerZone";
import { LABELS, LANGUAGES } from "@/lib/languages";
import { playErrorSound, playKeySound } from "@/lib/sound";
import {
    CARET_STYLE_OPTIONS,
    CONFIDENCE_MODE_OPTIONS,
    FONT_SIZE_RANGE,
    LENGTH_OPTIONS,
    MODE_OPTIONS,
    QUICK_RESTART_OPTIONS,
    SMOOTH_CARET_OPTIONS,
    SOUND_ON_CLICK_OPTIONS,
    SOUND_VOLUME_RANGE,
    STOP_ON_ERROR_OPTIONS,
    TIME_OPTIONS,
    useSettings,
} from "@/lib/settings";

const LANGUAGE_OPTIONS = LANGUAGES.map((value) => ({ value, label: LABELS[value] }));

type SectionId = "behavior" | "input" | "sound" | "caret" | "appearance" | "theme" | "danger-zone";

const ALL_SECTIONS: readonly (SectionNavItem & { id: SectionId })[] = [
    { id: "behavior", label: "behavior" },
    { id: "input", label: "input" },
    { id: "sound", label: "sound" },
    { id: "caret", label: "caret" },
    { id: "appearance", label: "appearance" },
    { id: "theme", label: "theme" },
    { id: "danger-zone", label: "danger zone", danger: true },
];

type SettingMeta = {
    id: string;
    section: SectionId;
    search: string;
};

const SETTING_INDEX: readonly SettingMeta[] = [
    { id: "language", section: "behavior", search: "behavior language snippet default python javascript rust go java c++ c# swift ruby" },
    { id: "mode", section: "behavior", search: "behavior mode time length test type" },
    { id: "time", section: "behavior", search: "behavior time duration seconds countdown inf infinite" },
    { id: "length", section: "behavior", search: "behavior length snippet size short medium long" },
    { id: "quickRestart", section: "behavior", search: "behavior quick restart key shortcut tab esc off keyboard" },
    { id: "blindMode", section: "behavior", search: "behavior blind mode hide errors highlight accuracy" },
    { id: "autoCompleteBrackets", section: "input", search: "input autocomplete brackets auto close pairs braces parens" },
    { id: "stopOnError", section: "input", search: "input stop on error letter block wrong character mistake" },
    { id: "confidenceMode", section: "input", search: "input confidence mode disable backspace no delete" },
    { id: "soundOnClick", section: "sound", search: "sound on keypress click mechanical soft audio keyboard" },
    { id: "soundOnError", section: "sound", search: "sound on error wrong key audio thud mistake" },
    { id: "soundVolume", section: "sound", search: "sound volume level slider loudness audio" },
    { id: "caretStyle", section: "caret", search: "caret cursor style line block outline underline off" },
    { id: "smoothCaret", section: "caret", search: "caret cursor smooth animation slow medium fast off" },
    { id: "fontSize", section: "appearance", search: "appearance font size text scale zoom code rem" },
    { id: "showLineNumbers", section: "appearance", search: "appearance line numbers gutter hide show" },
    { id: "showLiveWpm", section: "appearance", search: "appearance live wpm speed counter stats" },
    { id: "showLiveAccuracy", section: "appearance", search: "appearance live accuracy percentage stats" },
    { id: "focusMode", section: "appearance", search: "appearance focus mode hide ui navbar footer chrome while typing" },
    { id: "theme", section: "theme", search: "theme syntax colors palette dracula gruvbox atom one dark night owl solarized" },
    { id: "export", section: "danger-zone", search: "danger zone export settings json copy download backup" },
    { id: "import", section: "danger-zone", search: "danger zone import settings json paste upload restore" },
    { id: "reset", section: "danger-zone", search: "danger zone reset defaults restore factory clear" },
];

export default function SettingsPage() {
    const { settings, set, hydrated } = useSettings();
    const [query, setQuery] = useState("");
    const [activeSection, setActiveSection] = useState<SectionId>("behavior");
    const [collapsed, setCollapsed] = useState<Record<SectionId, boolean>>({
        behavior: false,
        input: false,
        sound: false,
        caret: false,
        appearance: false,
        theme: false,
        "danger-zone": false,
    });

    const normalizedQuery = query.trim().toLowerCase();
    const isSearching = normalizedQuery.length > 0;

    const matchingIds = useMemo(() => {
        if (!normalizedQuery) return new Set(SETTING_INDEX.map((item) => item.id));
        const terms = normalizedQuery.split(/\s+/);
        return new Set(
            SETTING_INDEX.filter((item) => terms.every((term) => item.search.includes(term))).map((item) => item.id),
        );
    }, [normalizedQuery]);

    const visibleSections = useMemo(
        () => ALL_SECTIONS.filter((section) => SETTING_INDEX.some((item) => item.section === section.id && matchingIds.has(item.id))),
        [matchingIds],
    );

    useEffect(() => {
        if (visibleSections.length === 0) return;
        const elements = visibleSections
            .map((section) => document.getElementById(section.id))
            .filter((el): el is HTMLElement => el !== null);
        if (elements.length === 0) return;

        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
                if (visible[0]?.target.id) {
                    setActiveSection(visible[0].target.id as SectionId);
                }
            },
            { rootMargin: "-80px 0px -65% 0px", threshold: 0 },
        );

        elements.forEach((el) => observer.observe(el));
        return () => observer.disconnect();
    }, [visibleSections]);

    function show(id: string) {
        return matchingIds.has(id);
    }

    function hasSection(section: SectionId) {
        return visibleSections.some((item) => item.id === section);
    }

    function isOpen(section: SectionId) {
        return isSearching || !collapsed[section];
    }

    function toggleSection(section: SectionId) {
        setCollapsed((prev) => ({ ...prev, [section]: !prev[section] }));
    }

    function jumpToSection(id: string) {
        const sectionId = id as SectionId;
        setCollapsed((prev) => ({ ...prev, [sectionId]: false }));
        setActiveSection(sectionId);
        window.requestAnimationFrame(() => {
            document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
    }

    return (
        <PageShell className="max-w-4xl">
            <PageHeader
                title="settings"
                subtitle="saved in this browser"
                actions={
                    <Button variant="secondary" size="sm" asChild>
                        <Link href="/">back to test</Link>
                    </Button>
                }
            />

            <div className="flex flex-col gap-4">
                <div className="relative">
                    <Search
                        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                        strokeWidth={1.5}
                        aria-hidden
                    />
                    <Input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="search settings…"
                        aria-label="search settings"
                        className="pl-10 pr-10"
                    />
                    {query && (
                        <button
                            type="button"
                            aria-label="clear search"
                            onClick={() => setQuery("")}
                            className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
                        >
                            <X className="size-4" strokeWidth={1.5} />
                        </button>
                    )}
                </div>

                <SectionNav
                    sections={visibleSections}
                    activeId={activeSection}
                    onJump={jumpToSection}
                />
            </div>

            {visibleSections.length === 0 ? (
                <EmptyState
                    title="no matching settings"
                    description={`nothing matched “${query.trim()}”.`}
                    action={
                        <Button variant="secondary" size="sm" onClick={() => setQuery("")}>
                            clear search
                        </Button>
                    }
                />
            ) : (
                <div className={`flex flex-col gap-8 transition-opacity duration-150 ${hydrated ? "opacity-100" : "opacity-0"}`}>
                    {hasSection("behavior") && (
                        <SettingsSection
                            id="behavior"
                            title="behavior"
                            open={isOpen("behavior")}
                            onToggle={() => toggleSection("behavior")}
                        >
                            {show("language") && (
                                <SettingRow
                                    icon={Code2}
                                    title="language"
                                    description="default snippet language for new tests"
                                >
                                    <Select
                                        label="language"
                                        options={LANGUAGE_OPTIONS}
                                        value={settings.language}
                                        onChange={(value) => set("language", value)}
                                    />
                                </SettingRow>
                            )}
                            {show("mode") && (
                                <SettingRow
                                    icon={SlidersHorizontal}
                                    title="test mode"
                                    description="end the test after a time limit or a snippet length"
                                >
                                    <SegmentedControl
                                        label="test mode"
                                        options={MODE_OPTIONS.map((value) => ({ value, label: value }))}
                                        value={settings.mode}
                                        onChange={(value) => set("mode", value)}
                                    />
                                </SettingRow>
                            )}
                            {show("time") && (
                                <SettingRow
                                    icon={Timer}
                                    title="time duration"
                                    description="seconds per timed test (inf runs as a stopwatch)"
                                >
                                    <SegmentedControl
                                        label="time duration"
                                        options={TIME_OPTIONS.map((value) => ({
                                            value,
                                            label: value === "inf" ? "inf" : `${value}s`,
                                        }))}
                                        value={settings.time}
                                        onChange={(value) => set("time", value)}
                                    />
                                </SettingRow>
                            )}
                            {show("length") && (
                                <SettingRow
                                    icon={Ruler}
                                    title="snippet length"
                                    description="snippet size when using length mode"
                                >
                                    <SegmentedControl
                                        label="snippet length"
                                        options={LENGTH_OPTIONS.map((value) => ({ value, label: value }))}
                                        value={settings.length}
                                        onChange={(value) => set("length", value)}
                                    />
                                </SettingRow>
                            )}
                            {show("quickRestart") && (
                                <SettingRow
                                    icon={Keyboard}
                                    title="quick restart"
                                    description="press tab or esc to immediately restart the test"
                                >
                                    <SegmentedControl
                                        label="quick restart"
                                        options={QUICK_RESTART_OPTIONS.map((value) => ({ value, label: value }))}
                                        value={settings.quickRestart}
                                        onChange={(value) => set("quickRestart", value)}
                                    />
                                </SettingRow>
                            )}
                            {show("blindMode") && (
                                <SettingRow
                                    icon={EyeOff}
                                    title="blind mode"
                                    description="hide error highlights while typing; mistakes appear on the results screen"
                                >
                                    <Toggle
                                        aria-label="blind mode"
                                        checked={settings.blindMode}
                                        onCheckedChange={(checked) => set("blindMode", checked)}
                                    />
                                </SettingRow>
                            )}
                        </SettingsSection>
                    )}

                    {hasSection("input") && (
                        <SettingsSection
                            id="input"
                            title="input"
                            open={isOpen("input")}
                            onToggle={() => toggleSection("input")}
                        >
                            {show("autoCompleteBrackets") && (
                                <SettingRow
                                    icon={Braces}
                                    title="autocomplete brackets"
                                    description="auto-complete the matching closing bracket when you type an opening one"
                                >
                                    <Toggle
                                        aria-label="autocomplete brackets"
                                        checked={settings.autoCompleteBrackets}
                                        onCheckedChange={(checked) => set("autoCompleteBrackets", checked)}
                                    />
                                </SettingRow>
                            )}
                            {show("stopOnError") && (
                                <SettingRow
                                    icon={ShieldAlert}
                                    title="stop on error"
                                    description="hold the caret on wrong characters until you type the expected one"
                                >
                                    <SegmentedControl
                                        label="stop on error"
                                        options={STOP_ON_ERROR_OPTIONS.map((value) => ({ value, label: value }))}
                                        value={settings.stopOnError}
                                        onChange={(value) => set("stopOnError", value)}
                                    />
                                </SettingRow>
                            )}
                            {show("confidenceMode") && (
                                <SettingRow
                                    icon={Eye}
                                    title="confidence mode"
                                    description="disable backspace during a run so you keep moving forward"
                                >
                                    <SegmentedControl
                                        label="confidence mode"
                                        options={CONFIDENCE_MODE_OPTIONS.map((value) => ({ value, label: value }))}
                                        value={settings.confidenceMode}
                                        onChange={(value) => set("confidenceMode", value)}
                                    />
                                </SettingRow>
                            )}
                        </SettingsSection>
                    )}

                    {hasSection("sound") && (
                        <SettingsSection
                            id="sound"
                            title="sound"
                            open={isOpen("sound")}
                            onToggle={() => toggleSection("sound")}
                        >
                            {show("soundOnClick") && (
                                <SettingRow
                                    icon={Volume2}
                                    title="play sound on click"
                                    description="synthesized keypress sound using web audio (off by default)"
                                >
                                    <SegmentedControl
                                        label="play sound on click"
                                        options={SOUND_ON_CLICK_OPTIONS.map((value) => ({ value, label: value }))}
                                        value={settings.soundOnClick}
                                        onChange={(value) => {
                                            set("soundOnClick", value);
                                            if (value !== "off") playKeySound(value, settings.soundVolume);
                                        }}
                                    />
                                </SettingRow>
                            )}
                            {show("soundOnError") && (
                                <SettingRow
                                    icon={VolumeX}
                                    title="play sound on error"
                                    description="play a low thud when you type an incorrect character"
                                >
                                    <Toggle
                                        aria-label="play sound on error"
                                        checked={settings.soundOnError}
                                        onCheckedChange={(checked) => {
                                            set("soundOnError", checked);
                                            if (checked) playErrorSound(settings.soundVolume);
                                        }}
                                    />
                                </SettingRow>
                            )}
                            {show("soundVolume") && (
                                <SettingRow
                                    icon={Volume2}
                                    title="sound volume"
                                    description="volume for keypress and error sounds"
                                >
                                    <div className="flex w-52 items-center gap-3">
                                        <Slider
                                            aria-label="sound volume"
                                            min={SOUND_VOLUME_RANGE.min}
                                            max={SOUND_VOLUME_RANGE.max}
                                            step={SOUND_VOLUME_RANGE.step}
                                            value={[settings.soundVolume]}
                                            onValueChange={([value]) => {
                                                const rounded = Math.round(value * 10) / 10;
                                                set("soundVolume", rounded);
                                            }}
                                            onValueCommit={([value]) => {
                                                const rounded = Math.round(value * 10) / 10;
                                                const profile = settings.soundOnClick === "off" ? "click" : settings.soundOnClick;
                                                playKeySound(profile, rounded);
                                            }}
                                        />
                                        <span className="w-10 text-right text-xs tabular-nums text-muted-foreground">
                                            {Math.round(settings.soundVolume * 100)}%
                                        </span>
                                    </div>
                                </SettingRow>
                            )}
                        </SettingsSection>
                    )}

                    {hasSection("caret") && (
                        <SettingsSection
                            id="caret"
                            title="caret"
                            open={isOpen("caret")}
                            onToggle={() => toggleSection("caret")}
                        >
                            {show("caretStyle") && (
                                <SettingRow
                                    icon={TextCursor}
                                    title="caret style"
                                    description="shape of the typing cursor inside the code area"
                                >
                                    <SegmentedControl
                                        label="caret style"
                                        options={CARET_STYLE_OPTIONS.map((value) => ({ value, label: value }))}
                                        value={settings.caretStyle}
                                        onChange={(value) => set("caretStyle", value)}
                                    />
                                </SettingRow>
                            )}
                            {show("smoothCaret") && (
                                <SettingRow
                                    icon={Sparkles}
                                    title="smooth caret"
                                    description="glide the caret smoothly between characters"
                                >
                                    <SegmentedControl
                                        label="smooth caret"
                                        options={SMOOTH_CARET_OPTIONS.map((value) => ({ value, label: value }))}
                                        value={settings.smoothCaret}
                                        onChange={(value) => set("smoothCaret", value)}
                                    />
                                </SettingRow>
                            )}
                        </SettingsSection>
                    )}

                    {hasSection("appearance") && (
                        <SettingsSection
                            id="appearance"
                            title="appearance"
                            open={isOpen("appearance")}
                            onToggle={() => toggleSection("appearance")}
                        >
                            {show("fontSize") && (
                                <SettingRow
                                    icon={Type}
                                    title="font size"
                                    description="size of the code inside the typing area"
                                >
                                    <div className="flex w-52 items-center gap-3">
                                        <Slider
                                            aria-label="font size"
                                            min={FONT_SIZE_RANGE.min}
                                            max={FONT_SIZE_RANGE.max}
                                            step={FONT_SIZE_RANGE.step}
                                            value={[settings.fontSize]}
                                            onValueChange={([value]) => set("fontSize", value)}
                                        />
                                        <span className="w-12 text-right text-xs tabular-nums text-muted-foreground">
                                            {settings.fontSize.toFixed(2)}rem
                                        </span>
                                    </div>
                                </SettingRow>
                            )}
                            {show("showLineNumbers") && (
                                <SettingRow
                                    icon={Hash}
                                    title="line numbers"
                                    description="show the line number gutter beside the code"
                                >
                                    <Toggle
                                        aria-label="line numbers"
                                        checked={settings.showLineNumbers}
                                        onCheckedChange={(checked) => set("showLineNumbers", checked)}
                                    />
                                </SettingRow>
                            )}
                            {show("showLiveWpm") && (
                                <SettingRow
                                    icon={Gauge}
                                    title="live wpm"
                                    description="display your current adjusted wpm next to the timer while typing"
                                >
                                    <Toggle
                                        aria-label="live wpm"
                                        checked={settings.showLiveWpm}
                                        onCheckedChange={(checked) => set("showLiveWpm", checked)}
                                    />
                                </SettingRow>
                            )}
                            {show("showLiveAccuracy") && (
                                <SettingRow
                                    icon={Activity}
                                    title="live accuracy"
                                    description="display your current accuracy percentage next to the timer while typing"
                                >
                                    <Toggle
                                        aria-label="live accuracy"
                                        checked={settings.showLiveAccuracy}
                                        onCheckedChange={(checked) => set("showLiveAccuracy", checked)}
                                    />
                                </SettingRow>
                            )}
                            {show("focusMode") && (
                                <SettingRow
                                    icon={Focus}
                                    title="focus mode"
                                    description="fade out the navbar and footer while a test is running"
                                >
                                    <Toggle
                                        aria-label="focus mode"
                                        checked={settings.focusMode}
                                        onCheckedChange={(checked) => set("focusMode", checked)}
                                    />
                                </SettingRow>
                            )}
                        </SettingsSection>
                    )}

                    {hasSection("theme") && (
                        <SettingsSection
                            id="theme"
                            title="theme"
                            open={isOpen("theme")}
                            onToggle={() => toggleSection("theme")}
                        >
                            {show("theme") && (
                                <div className="flex flex-col gap-1 pt-2">
                                    <div className="flex items-center gap-2">
                                        <Palette className="size-4 text-muted-foreground" strokeWidth={1.5} aria-hidden />
                                        <span className="text-sm font-medium text-foreground">syntax theme</span>
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        colors for the code you type (also available in the footer)
                                    </p>
                                    <ThemeGrid
                                        selectedTheme={settings.theme}
                                        onSelectTheme={(value) => set("theme", value)}
                                        showLineNumbers={settings.showLineNumbers}
                                    />
                                </div>
                            )}
                        </SettingsSection>
                    )}

                    {hasSection("danger-zone") && (
                        <SettingsSection
                            id="danger-zone"
                            title="danger zone"
                            open={isOpen("danger-zone")}
                            onToggle={() => toggleSection("danger-zone")}
                            danger
                        >
                            <DangerZone
                                showExport={show("export")}
                                showImport={show("import")}
                                showReset={show("reset")}
                            />
                        </SettingsSection>
                    )}
                </div>
            )}
        </PageShell>
    );
}
