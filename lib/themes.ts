import {
    atomOneDark,
    gruvboxDark,
    dracula,
    gradientDark,
    atelierCaveDark,
    solarizedDark,
    dark,
    nightOwl,
} from "react-syntax-highlighter/dist/esm/styles/hljs";
import type { CSSProperties } from "react";
import { DEFAULT_SETTINGS, type ThemeName } from "@/lib/settings/schema";

export type Theme = { [key: string]: CSSProperties };

export const THEMES: { name: ThemeName; style: Theme }[] = [
    { name: "atom one dark", style: atomOneDark },
    { name: "atelier cave dark", style: atelierCaveDark },
    { name: "dracula", style: dracula },
    { name: "gruvbox dark", style: gruvboxDark },
    { name: "gradient dark", style: gradientDark },
    { name: "night owl", style: nightOwl },
    { name: "plain dark", style: dark },
    { name: "solarized dark", style: solarizedDark },
];

export const DEFAULT_THEME = THEMES.find(({ name }) => name === DEFAULT_SETTINGS.theme) ?? THEMES[0];

export function getTheme(name: ThemeName) {
    return THEMES.find((theme) => theme.name === name) ?? DEFAULT_THEME;
}
