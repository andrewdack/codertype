"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import type { SettingKey, Settings } from "./schema";
import {
    getServerSettingsSnapshot,
    getSettingsSnapshot,
    resetStoredSettings,
    subscribeSettings,
    writeSettings,
} from "./store";

export type SettingsContextValue = {
    /** Current settings. Defaults during SSR and the first client render. */
    settings: Settings;
    get: <K extends SettingKey>(key: K) => Settings[K];
    set: <K extends SettingKey>(key: K, value: Settings[K]) => void;
    update: (changes: Partial<Settings>) => void;
    /** Resets the given keys, or every setting when called without arguments. */
    reset: (keys?: SettingKey[]) => void;
    /** False until stored settings have been read on the client. */
    hydrated: boolean;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

const noopSubscribe = () => () => {};

export function SettingsProvider({ children }: { children: React.ReactNode }) {
    const settings = useSyncExternalStore(subscribeSettings, getSettingsSnapshot, getServerSettingsSnapshot);
    const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);

    const get = useCallback(<K extends SettingKey>(key: K) => settings[key], [settings]);
    const set = useCallback(<K extends SettingKey>(key: K, value: Settings[K]) => {
        writeSettings({ [key]: value } as Partial<Settings>);
    }, []);

    const value = useMemo<SettingsContextValue>(() => ({
        settings,
        get,
        set,
        update: writeSettings,
        reset: resetStoredSettings,
        hydrated,
    }), [settings, get, set, hydrated]);

    return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
    const context = useContext(SettingsContext);
    if (!context) throw new Error("useSettings must be used inside <SettingsProvider> (mounted in app/layout.tsx)");
    return context;
}

/** `const [language, setLanguage] = useSetting("language")` */
export function useSetting<K extends SettingKey>(key: K): [Settings[K], (value: Settings[K]) => void] {
    const { settings, set } = useSettings();
    const setValue = useCallback((value: Settings[K]) => set(key, value), [key, set]);
    return [settings[key], setValue];
}
