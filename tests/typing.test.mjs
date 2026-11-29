import assert from "node:assert/strict";
import test from "node:test";
import { applyTyping } from "../utils/typing.ts";

test("typing counts only manual characters and stays within the snippet", () => {
    const start = { typed: "", totalTyped: 0, totalErrors: 0 };
    const code = "a()\n\n\tb";
    const closingPairs = new Map([[2, 1]]);
    const first = applyTyping(start, code, "a(", closingPairs);
    assert.deepEqual(first, { typed: "a()", totalTyped: 2, totalErrors: 0 });
    assert.deepEqual(applyTyping(first, code, "\nxo", closingPairs), {
        typed: "a()\n\n\tx",
        totalTyped: 4,
        totalErrors: 1,
    });
    assert.deepEqual(applyTyping(start, code, "a("), {
        typed: "a(",
        totalTyped: 2,
        totalErrors: 0,
    });
});
