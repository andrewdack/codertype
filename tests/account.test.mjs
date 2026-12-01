import assert from "node:assert/strict";
import test from "node:test";
import {
    activity,
    dayKey,
    formatDuration,
    languageBreakdown,
    personalBests,
    progressSeries,
    rollingAverage,
    sortResults,
    summarize,
} from "../components/account/stats.ts";

let next = 0;
function result(overrides = {}) {
    next++;
    return {
        id: `r${String(next).padStart(3, "0")}`,
        wpm: 60,
        accuracy: 95,
        language: "python",
        mode: "30s",
        duration: 30,
        created_at: new Date(2026, 10, 1, 12).toISOString(),
        ...overrides,
    };
}

test("summary ignores runs under 50% accuracy for wpm and accuracy", () => {
    const rows = [result({ wpm: 80 }), result({ wpm: 0, accuracy: 40 }), result({ wpm: 40, duration: 15.5 })];
    const summary = summarize(rows);
    assert.equal(summary.testsCompleted, 3);
    assert.equal(summary.timeTypingSeconds, 75.5);
    assert.equal(summary.highestWpm, 80);
    assert.equal(summary.averageWpm, 60);
    assert.equal(summary.averageLast10Wpm, 60);
});

test("personal bests per mode respect the language filter", () => {
    const rows = [
        result({ wpm: 70, mode: "15s", language: "rust" }),
        result({ wpm: 90, mode: "15s", language: "python" }),
        result({ wpm: 50, mode: "short", language: "rust" }),
        result({ wpm: 99, mode: "infinite" }),
    ];
    const all = personalBests(rows);
    assert.equal(all["15s"].wpm, 90);
    assert.equal(all.short.wpm, 50);
    assert.equal(all["60s"], null);
    assert.equal(personalBests(rows, "rust")["15s"].wpm, 70);
    assert.equal(personalBests(rows, "go").short, null);
});

test("rolling average uses a trailing window", () => {
    assert.deepEqual(rollingAverage([10, 20, 30, 40], 2), [10, 15, 25, 35]);
});

test("progress series is oldest first and averages over earlier runs too", () => {
    const newestFirst = Array.from({ length: 12 }, (_, index) => result({ wpm: 120 - index * 10 }));
    const series = progressSeries(newestFirst, { language: null, mode: null }, 2);
    assert.deepEqual(series.map((point) => point.wpm), [110, 120]);
    assert.deepEqual(series.map((point) => point.test), [11, 12]);
    // average of the 10 runs ending at the newest one: 120 … 30
    assert.equal(series.at(-1).average, 75);
});

test("activity buckets by local day and tracks streaks", () => {
    const today = new Date(2026, 11, 2, 15);
    const rows = [
        result({ created_at: new Date(2026, 11, 2, 9).toISOString() }),
        result({ created_at: new Date(2026, 11, 1, 23).toISOString() }),
        result({ created_at: new Date(2026, 11, 1, 1).toISOString() }),
        result({ created_at: new Date(2026, 10, 20, 8).toISOString() }),
        result({ created_at: new Date(2026, 10, 19, 8).toISOString() }),
        result({ created_at: new Date(2026, 10, 18, 8).toISOString() }),
    ];
    const data = activity(rows, today);
    assert.equal(data.weeks.length, 53);
    assert.ok(data.weeks.every((week) => week.length === 7 && week[0].date.getDay() === 0));
    assert.equal(data.total, 6);
    assert.equal(data.max, 2);
    assert.equal(data.activeDays, 5);
    assert.equal(data.currentStreak, 2);
    assert.equal(data.longestStreak, 3);
    const last = data.weeks.at(-1);
    assert.equal(last.find((day) => day.key === dayKey(today)).count, 1);
    assert.ok(last.filter((day) => day.date > today).every((day) => day.future));
});

test("language breakdown sorts by tests", () => {
    const rows = [result({ language: "go", wpm: 30 }), result({ language: "go", wpm: 50 }), result({ language: "rust" })];
    const [go, rust] = languageBreakdown(rows);
    assert.equal(go.language, "go");
    assert.equal(go.tests, 2);
    assert.equal(go.averageWpm, 40);
    assert.equal(go.bestWpm, 50);
    assert.equal(rust.tests, 1);
});

test("history sorting and duration formatting", () => {
    const rows = [result({ wpm: 50 }), result({ wpm: 70 }), result({ wpm: 60 })];
    assert.deepEqual(sortResults(rows, "wpm", "desc").map((row) => row.wpm), [70, 60, 50]);
    assert.deepEqual(sortResults(rows, "wpm", "asc").map((row) => row.wpm), [50, 60, 70]);
    assert.equal(formatDuration(59.6), "1:00");
    assert.equal(formatDuration(3725), "1:02:05");
});
