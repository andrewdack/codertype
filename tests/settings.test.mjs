import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
    DEFAULT_SETTINGS,
    SETTINGS_VERSION,
    exportSettingsJson,
    importSettingsJson,
    loadSettings,
    numberInRange,
    parseSettings,
    serializeSettings,
} from "../lib/settings/schema.ts";

test("missing or corrupt storage falls back to defaults", () => {
    assert.deepEqual(loadSettings(null), DEFAULT_SETTINGS);
    assert.deepEqual(loadSettings("{not json"), DEFAULT_SETTINGS);
    assert.deepEqual(loadSettings("[]", "42"), DEFAULT_SETTINGS);
});

test("invalid values reset per key and unknown keys are dropped", () => {
    const parsed = parseSettings({ language: "rust", time: 45, autoCompleteBrackets: "yes", extra: 1 });
    assert.deepEqual(parsed, { ...DEFAULT_SETTINGS, language: "rust" });
});

test("round-trips through the versioned envelope", () => {
    const settings = { ...DEFAULT_SETTINGS, theme: "dracula", mode: "length", length: "long", time: "inf" };
    const raw = serializeSettings(settings);
    assert.equal(JSON.parse(raw).version, SETTINGS_VERSION);
    assert.deepEqual(loadSettings(raw), settings);
});

test("migrates the legacy codertype:preferences shape", () => {
    const legacy = JSON.stringify({
        language: "go",
        theme: "night owl",
        settings: { type: "length", time: 60, length: "short" },
        autoCompleteBrackets: false,
    });
    assert.deepEqual(loadSettings(null, legacy), {
        ...DEFAULT_SETTINGS,
        language: "go",
        theme: "night owl",
        mode: "length",
        time: 60,
        length: "short",
        autoCompleteBrackets: false,
    });
});

test("the versioned key wins over legacy preferences", () => {
    const raw = serializeSettings({ ...DEFAULT_SETTINGS, language: "java" });
    assert.equal(loadSettings(raw, JSON.stringify({ language: "go" })).language, "java");
});

test("numberInRange validates bounds and steps", () => {
    const setting = numberInRange(1, 0, 2, 0.5);
    assert.equal(setting.parse(1.5), 1.5);
    assert.equal(setting.parse(1.2), undefined);
    assert.equal(setting.parse(3), undefined);
    assert.equal(setting.parse("1"), undefined);
});

test("parses extended behavior, input, sound, caret and appearance keys", () => {
    const valid = parseSettings({
        quickRestart: "esc",
        blindMode: true,
        stopOnError: "letter",
        confidenceMode: "on",
        soundOnClick: "mechanical",
        soundOnError: true,
        soundVolume: 0.8,
        caretStyle: "block",
        smoothCaret: "fast",
        fontSize: 2,
        showLineNumbers: false,
        showLiveWpm: true,
        showLiveAccuracy: true,
        focusMode: false,
    });
    assert.equal(valid.quickRestart, "esc");
    assert.equal(valid.blindMode, true);
    assert.equal(valid.stopOnError, "letter");
    assert.equal(valid.confidenceMode, "on");
    assert.equal(valid.soundOnClick, "mechanical");
    assert.equal(valid.soundOnError, true);
    assert.equal(valid.soundVolume, 0.8);
    assert.equal(valid.caretStyle, "block");
    assert.equal(valid.smoothCaret, "fast");
    assert.equal(valid.fontSize, 2);
    assert.equal(valid.showLineNumbers, false);
    assert.equal(valid.showLiveWpm, true);
    assert.equal(valid.showLiveAccuracy, true);
    assert.equal(valid.focusMode, false);

    const invalid = parseSettings({
        quickRestart: "space",
        caretStyle: "beam",
        soundVolume: 1.5,
        fontSize: 1.33,
        stopOnError: "word",
    });
    assert.equal(invalid.quickRestart, DEFAULT_SETTINGS.quickRestart);
    assert.equal(invalid.caretStyle, DEFAULT_SETTINGS.caretStyle);
    assert.equal(invalid.soundVolume, DEFAULT_SETTINGS.soundVolume);
    assert.equal(invalid.fontSize, DEFAULT_SETTINGS.fontSize);
    assert.equal(invalid.stopOnError, DEFAULT_SETTINGS.stopOnError);
});

test("exportSettingsJson and importSettingsJson round-trip and reject bad input", () => {
    const custom = { ...DEFAULT_SETTINGS, theme: "dracula", caretStyle: "underline", fontSize: 1.75 };
    const exported = exportSettingsJson(custom);
    const imported = importSettingsJson(exported);
    assert.equal(imported.ok, true);
    if (imported.ok) {
        assert.deepEqual(imported.settings, custom);
    }

    const flat = importSettingsJson(JSON.stringify({ theme: "night owl", blindMode: true, unknownKey: 123 }));
    assert.equal(flat.ok, true);
    if (flat.ok) {
        assert.equal(flat.settings.theme, "night owl");
        assert.equal(flat.settings.blindMode, true);
        assert.equal(flat.importedCount, 2);
    }

    assert.equal(importSettingsJson("").ok, false);
    assert.equal(importSettingsJson("{bad").ok, false);
    assert.equal(importSettingsJson("[]").ok, false);
    assert.equal(importSettingsJson(JSON.stringify({ foo: "bar" })).ok, false);
});

test("every setting on the settings page is in SETTING_INDEX", () => {
    // A setting missing from the index never renders, so catch it here.
    const page = readFileSync(new URL("../app/settings/page.tsx", import.meta.url), "utf8");
    const indexed = new Set([...page.matchAll(/\{ id: "([^"]+)", section:/g)].map((match) => match[1]));
    const shown = [...page.matchAll(/show\("([^"]+)"\)/g)].map((match) => match[1]);
    assert.ok(shown.length > 0);
    for (const id of shown) assert.ok(indexed.has(id), `show("${id}") has no SETTING_INDEX entry`);
});
