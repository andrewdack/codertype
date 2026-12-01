// Dependency-free so lib/settings/schema.ts (and node tests) can import it.
export const LANGUAGES = ["javascript", "python", "java", "ruby", "cpp", "csharp", "rust", "swift", "go"] as const;
export type Language = typeof LANGUAGES[number];

// Display names. UI copy is lowercase, so always render LABELS[id], never the raw id.
export const LABELS: Record<Language, string> = {
    javascript: "javascript",
    python: "python",
    java: "java",
    ruby: "ruby",
    cpp: "c++",
    csharp: "c#",
    rust: "rust",
    swift: "swift",
    go: "go",
};

export function isLanguage(value: unknown): value is Language {
    return (LANGUAGES as readonly unknown[]).includes(value);
}

export function languageLabel(value: string): string {
    return isLanguage(value) ? LABELS[value] : value;
}
