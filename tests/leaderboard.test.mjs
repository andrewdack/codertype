import assert from "node:assert/strict";
import test from "node:test";
import {
    DEFAULT_QUERY,
    formatCountdown,
    formatRelative,
    nextReset,
    pageCount,
    pageOfRank,
    parseBoardQuery,
    serializeBoardQuery,
} from "../components/leaderboard/query.ts";

test("parses shareable leaderboard urls and drops invalid params", () => {
    const params = new URLSearchParams("timeframe=daily&language=cpp&mode=30s&page=3");
    assert.deepEqual(parseBoardQuery(params), { timeframe: "daily", language: "cpp", mode: "30s", page: 3 });
    const junk = new URLSearchParams("timeframe=monthly&language=cobol&mode=5s&page=-2");
    assert.deepEqual(parseBoardQuery(junk), DEFAULT_QUERY);
    assert.equal(parseBoardQuery(new URLSearchParams("page=1.5")).page, 1);
});

test("serializes only non-default params", () => {
    assert.equal(serializeBoardQuery(DEFAULT_QUERY), "");
    const query = { timeframe: "weekly", language: "rust", mode: "infinite", page: 2 };
    assert.equal(serializeBoardQuery(query), "timeframe=weekly&language=rust&mode=infinite&page=2");
    assert.deepEqual(parseBoardQuery(new URLSearchParams(serializeBoardQuery(query))), query);
});

test("maps ranks to pages", () => {
    assert.equal(pageOfRank(1), 1);
    assert.equal(pageOfRank(50), 1);
    assert.equal(pageOfRank(51), 2);
    assert.equal(pageCount(0), 1);
    assert.equal(pageCount(101), 3);
    assert.equal(pageCount(null), null);
});

test("daily resets at utc midnight and weekly on monday", () => {
    const wednesday = new Date("2026-12-02T15:30:00Z");
    assert.equal(nextReset("all", wednesday), null);
    assert.equal(nextReset("daily", wednesday).toISOString(), "2026-12-03T00:00:00.000Z");
    assert.equal(nextReset("weekly", wednesday).toISOString(), "2026-12-07T00:00:00.000Z");
    const sunday = new Date("2026-12-06T23:59:00Z");
    assert.equal(nextReset("weekly", sunday).toISOString(), "2026-12-07T00:00:00.000Z");
    const monday = new Date("2026-12-07T00:00:00Z");
    assert.equal(nextReset("weekly", monday).toISOString(), "2026-12-14T00:00:00.000Z");
});

test("formats countdowns and relative dates", () => {
    assert.equal(formatCountdown(45_000), "45s");
    assert.equal(formatCountdown((4 * 60 + 12) * 60_000), "4h 12m");
    assert.equal(formatCountdown((3 * 24 + 2) * 3_600_000), "3d 2h");
    const now = new Date("2026-12-02T12:00:00Z");
    assert.equal(formatRelative("2026-12-02T11:59:30Z", now), "just now");
    assert.equal(formatRelative("2026-12-02T09:00:00Z", now), "3h ago");
    assert.equal(formatRelative("2026-11-29T12:00:00Z", now), "3d ago");
    assert.equal(formatRelative("2026-08-01T12:00:00Z", now), "4mo ago");
    assert.equal(formatRelative("2024-12-01T12:00:00Z", now), "2y ago");
    assert.equal(formatRelative("not a date", now), "—");
});
