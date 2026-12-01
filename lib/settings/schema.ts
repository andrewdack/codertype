// Pure, dependency-free settings schema. Keep imports relative with a .ts
// extension (no "@/" aliases, no React) so `node --test` can load this file.
import { LANGUAGES } from "../languages.ts";

export const SETTINGS_STORAGE_KEY = "codertype:settings";
export const LEGACY_PREFERENCES_KEY = "codertype:preferences";
export const SETTINGS_VERSION = 1;

export const THEME_NAMES = [
    "atom one dark",
    "atelier cave dark",
    "dracula",
    "gruvbox dark",
    "gradient dark",
    "night owl",
    "plain dark",
    "solarized dark",
] as const;
export const MODE_OPTIONS = ["time", "length"] as const;
export const TIME_OPTIONS = [15, 30, 60, 120, "inf"] as const;
export const LENGTH_OPTIONS = ["short", "medium", "long"] as const;

export type ThemeName = typeof THEME_NAMES[number];
export type ModeOption = typeof MODE_OPTIONS[number];
export type TimeOption = typeof TIME_OPTIONS[number];
export type LengthOption = typeof LENGTH_OPTIONS[number];

export type SettingDefinition<T> = {
    default: T;
    /** Returns the value if it is valid for this setting, otherwise undefined. */
    parse: (value: unknown) => T | undefined;
    /** Every allowed value, for enum-like settings (settings page, command palette). */
    options?: readonly T[];
};

export function oneOf<const T extends readonly (string | number | boolean)[]>(
    options: T,
    fallback: T[number],
): SettingDefinition<T[number]> {
    return {
        default: fallback,
        options,
        parse: (value) => (options as readonly unknown[]).includes(value) ? value as T[number] : undefined,
    };
}

export function boolean(fallback: boolean): SettingDefinition<boolean> {
    return {
        default: fallback,
        options: [true, false],
        parse: (value) => typeof value === "boolean" ? value : undefined,
    };
}

export function numberInRange(fallback: number, min: number, max: number, step?: number): SettingDefinition<number> {
    return {
        default: fallback,
        parse: (value) => {
            if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) return undefined;
            if (step === undefined) return value;
            const steps = (value - min) / step;
            return Math.abs(steps - Math.round(steps)) < 1e-9 ? value : undefined;
        },
    };
}

/**
 * Add new settings here. A new key needs only a definition: missing or
 * invalid stored values fall back to the default, so no version bump is
 * needed. Bump SETTINGS_VERSION and add a MIGRATIONS entry only when an
 * existing key is renamed or its stored meaning changes.
 */
export const SETTINGS_SCHEMA = {
    theme: oneOf(THEME_NAMES, "atom one dark"),
    language: oneOf(LANGUAGES, "python"),
    mode: oneOf(MODE_OPTIONS, "time"),
    time: oneOf(TIME_OPTIONS, 30),
    length: oneOf(LENGTH_OPTIONS, "medium"),
    autoCompleteBrackets: boolean(true),
};

export type SettingsSchema = typeof SETTINGS_SCHEMA;
export type SettingKey = keyof SettingsSchema;
export type Settings = { [K in SettingKey]: SettingsSchema[K]["default"] };

export const SETTING_KEYS = Object.keys(SETTINGS_SCHEMA) as SettingKey[];

export const DEFAULT_SETTINGS: Settings = Object.fromEntries(
    SETTING_KEYS.map((key) => [key, SETTINGS_SCHEMA[key].default]),
) as Settings;

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Validates every key independently; unknown keys are dropped, bad values reset to defaults. */
export function parseSettings(value: unknown): Settings {
    const input = isRecord(value) ? value : {};
    return Object.fromEntries(
        SETTING_KEYS.map((key) => [key, SETTINGS_SCHEMA[key].parse(input[key]) ?? SETTINGS_SCHEMA[key].default]),
    ) as Settings;
}

/**
 * MIGRATIONS[n] upgrades stored settings from version n to n + 1.
 * Example for a future rename: `1: ({ autoCompleteBrackets, ...rest }) => ({ ...rest, autoClose: autoCompleteBrackets })`.
 */
const MIGRATIONS: Record<number, (settings: Record<string, unknown>) => Record<string, unknown>> = {};

/** Shape written by app/page.tsx before the settings store existed. */
function fromLegacyPreferences(value: unknown): Record<string, unknown> {
    if (!isRecord(value)) return {};
    const typing = isRecord(value.settings) ? value.settings : {};
    return {
        theme: value.theme,
        language: value.language,
        autoCompleteBrackets: value.autoCompleteBrackets,
        mode: typing.type,
        time: typing.time,
        length: typing.length,
    };
}

function parseJson(raw: string | null | undefined): unknown {
    if (!raw) return undefined;
    try {
        return JSON.parse(raw);
    } catch {
        return undefined;
    }
}

/** Turns raw localStorage strings into valid settings. Never throws. */
export function loadSettings(raw: string | null | undefined, legacyRaw?: string | null): Settings {
    const stored = parseJson(raw);
    if (isRecord(stored) && isRecord(stored.settings)) {
        let settings = stored.settings;
        let version = typeof stored.version === "number" ? stored.version : 0;
        while (version < SETTINGS_VERSION) {
            settings = MIGRATIONS[version]?.(settings) ?? settings;
            version += 1;
        }
        return parseSettings(settings);
    }
    return parseSettings(fromLegacyPreferences(parseJson(legacyRaw)));
}

export function serializeSettings(settings: Settings): string {
    return JSON.stringify({ version: SETTINGS_VERSION, settings });
}

export function settingsEqual(a: Settings, b: Settings): boolean {
    return SETTING_KEYS.every((key) => Object.is(a[key], b[key]));
}
