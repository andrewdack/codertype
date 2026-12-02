import assert from "node:assert/strict";
import test from "node:test";
import {
    afk,
    characterBreakdown,
    consistency,
    formatClock,
    invalidReason,
    isNewBest,
    readPendingResult,
    recordLocalBest,
    shareText,
    storePendingResult,
    PENDING_RESULT_MAX_AGE_MS,
} from "../lib/results.ts";

function memoryStorage() {
    const data = new Map();
    return {
        getItem: (key) => data.get(key) ?? null,
        setItem: (key, value) => data.set(key, String(value)),
        removeItem: (key) => data.delete(key),
    };
}

const steady = [1, 2, 3, 4].map((s) => ({ timeMs: s * 1000, totalTyped: s * 5 }));

test("consistency is 100 for a steady pace and drops for an uneven one", () => {
    assert.equal(consistency(steady), 100);
    const uneven = [
        { timeMs: 1000, totalTyped: 10 },
        { timeMs: 2000, totalTyped: 11 },
        { timeMs: 3000, totalTyped: 25 },
        { timeMs: 4000, totalTyped: 26 },
    ];
    const value = consistency(uneven);
    assert.ok(value !== null && value > 0 && value < 50);
    assert.equal(consistency(steady.slice(0, 1)), null);
});

test("afk counts seconds without keystrokes", () => {
    assert.deepEqual(afk(steady), { seconds: 0, percent: 0 });
    const idle = [
        { timeMs: 1000, totalTyped: 3 },
        { timeMs: 2000, totalTyped: 3 },
        { timeMs: 3000, totalTyped: 3 },
        { timeMs: 4000, totalTyped: 4 },
    ];
    assert.deepEqual(afk(idle), { seconds: 2, percent: 50 });
});

test("character breakdown splits keystrokes and finds uncorrected mistakes", () => {
    assert.deepEqual(characterBreakdown("abcd", "abxd", 6, 2), { correct: 4, incorrect: 2, uncorrected: 1 });
});

test("invalid runs are explained", () => {
    const base = { accuracy: 95, durationMs: 15000, totalTyped: 100, afkPercent: 0 };
    assert.equal(invalidReason(base), null);
    assert.equal(invalidReason({ ...base, accuracy: 49.9 }), "accuracy");
    assert.equal(invalidReason({ ...base, afkPercent: 60 }), "afk");
    assert.equal(invalidReason({ ...base, durationMs: 500 }), "too short");
    assert.equal(invalidReason({ ...base, totalTyped: 0 }), "too short");
});

test("local personal bests only move up and are idempotent per run", () => {
    const storage = memoryStorage();
    const run = { language: "python", mode: "30s", accuracy: 97 };
    assert.deepEqual(recordLocalBest(storage, { ...run, wpm: 60, runId: "a" }), { previousWpm: null });
    assert.deepEqual(recordLocalBest(storage, { ...run, wpm: 70, runId: "b" }), { previousWpm: 60 });
    assert.deepEqual(recordLocalBest(storage, { ...run, wpm: 70, runId: "b" }), { previousWpm: 60 });
    assert.deepEqual(recordLocalBest(storage, { ...run, wpm: 65, runId: "c" }), { previousWpm: 70 });
    assert.deepEqual(recordLocalBest(storage, { ...run, mode: "60s", wpm: 10, runId: "d" }), { previousWpm: null });
    assert.equal(isNewBest(70, 60), true);
    assert.equal(isNewBest(70, null), false);
    assert.equal(isNewBest(60, 60), false);
});

test("pending guest results expire and reject bad data", () => {
    const storage = memoryStorage();
    const payload = { wpm: 80, accuracy: 96, language: "go", mode: "15s", duration: 15, run_id: "x" };
    storePendingResult(storage, payload, 1000);
    assert.deepEqual(readPendingResult(storage, 2000), payload);
    assert.equal(readPendingResult(storage, 1000 + PENDING_RESULT_MAX_AGE_MS + 1), null);
    storage.setItem("codertype:pending-result", JSON.stringify({ payload: { ...payload, wpm: "fast" }, savedAt: 1000 }));
    assert.equal(readPendingResult(storage, 2000), null);
    storage.setItem("codertype:pending-result", "{oops");
    assert.equal(readPendingResult(storage, 2000), null);
});

test("share text and clock formatting", () => {
    assert.equal(
        shareText({ wpm: 81.7, accuracy: 96.25, rawWpm: 85.2, consistency: 78.4, language: "rust", mode: "30s" }),
        "codertype · rust · 30s\n81 wpm · 96.3% acc · 85 raw · 78% consistency",
    );
    assert.equal(formatClock(252), "4:12");
    assert.equal(formatClock(3909), "1:05:09");
    assert.equal(formatClock(59.6), "0:59");
});
