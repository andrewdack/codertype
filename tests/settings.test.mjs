import assert from "node:assert/strict";
import test from "node:test";
import {
    DEFAULT_SETTINGS,
    SETTINGS_VERSION,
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
