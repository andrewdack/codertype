import {
    DEFAULT_SETTINGS,
    LEGACY_PREFERENCES_KEY,
    SETTINGS_STORAGE_KEY,
    loadSettings,
    parseSettings,
    serializeSettings,
    settingsEqual,
    type SettingKey,
    type Settings,
} from "./schema";

// Module-level store read through useSyncExternalStore (see SettingsProvider).
let cache: Settings | undefined;
const listeners = new Set<() => void>();

function read(): Settings {
    try {
        const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
        return loadSettings(raw, raw ? null : localStorage.getItem(LEGACY_PREFERENCES_KEY));
    } catch {
        return DEFAULT_SETTINGS;
    }
}

function emit() {
    listeners.forEach((listener) => listener());
}

function handleStorage(event: StorageEvent) {
    if (event.key !== null && event.key !== SETTINGS_STORAGE_KEY) return;
    const next = read();
    if (cache && settingsEqual(cache, next)) return;
    cache = next;
    emit();
}

export function getSettingsSnapshot(): Settings {
    cache ??= read();
    return cache;
}

export function getServerSettingsSnapshot(): Settings {
    return DEFAULT_SETTINGS;
}

export function subscribeSettings(listener: () => void) {
    if (listeners.size === 0) window.addEventListener("storage", handleStorage);
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.removeEventListener("storage", handleStorage);
    };
}

export function writeSettings(changes: Partial<Settings>) {
    const current = getSettingsSnapshot();
    const next = parseSettings({ ...current, ...changes });
    if (settingsEqual(current, next)) return;
    cache = next;
    try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, serializeSettings(next));
    } catch {
        // Storage can be full or blocked; keep the change for this visit.
    }
    emit();
}

export function resetStoredSettings(keys?: SettingKey[]) {
    const defaults = keys
        ? Object.fromEntries(keys.map((key) => [key, DEFAULT_SETTINGS[key]]))
        : DEFAULT_SETTINGS;
    writeSettings(defaults);
}
