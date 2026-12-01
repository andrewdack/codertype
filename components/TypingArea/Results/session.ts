// Per-tab session counters for the results screen.
const counted = new Set<string>();

/** Counts a finished run once and returns how many runs finished in this tab. */
export function countSessionTest(runId: string): number {
    counted.add(runId);
    return counted.size;
}

/** Seconds since the page was loaded. */
export function sessionSeconds(): number {
    return performance.now() / 1000;
}
