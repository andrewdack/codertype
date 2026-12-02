import { LABELS, LANGUAGES } from "@/lib/languages";
import { formatDate } from "@/lib/format";
import { RESULT_MODES } from "@/lib/results";
import type { SelectOption } from "@/components/ui/select";

// Select values must be strings, so "all" stands in for "no filter".
export const ALL = "all";

export const LANGUAGE_FILTER_OPTIONS: SelectOption<string>[] = [
    { value: ALL, label: "all languages" },
    ...LANGUAGES.map((value) => ({ value, label: LABELS[value] })),
];

export const MODE_FILTER_OPTIONS: SelectOption<string>[] = [
    { value: ALL, label: "all modes" },
    ...RESULT_MODES.map((value) => ({ value, label: value })),
];

export function filterValue(value: string): string | null {
    return value === ALL ? null : value;
}

/** formatDate in the viewer's time zone (account data only renders on the client). */
export function localDate(value: string | Date, options: Intl.DateTimeFormatOptions = {}): string {
    return formatDate(value, { timeZone: undefined, ...options });
}

export function daysAgo(value: string | Date, now = new Date()): string {
    const days = Math.max(0, Math.floor((now.getTime() - new Date(value).getTime()) / 86_400_000));
    return days === 0 ? "today" : days === 1 ? "1 day ago" : `${days.toLocaleString("en-US")} days ago`;
}
