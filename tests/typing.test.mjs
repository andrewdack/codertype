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

test("only Enter advances past a line end", () => {
    const start = { typed: "", totalTyped: 0, totalErrors: 0 };
    const code = "a:\n\tb";
    assert.deepEqual(applyTyping(start, code, "a:x"), {
        typed: "a:",
        totalTyped: 3,
        totalErrors: 1,
    });
    assert.deepEqual(applyTyping(start, code, "a:x\nb"), {
        typed: "a:\n\tb",
        totalTyped: 5,
        totalErrors: 1,
    });
});

test("stopOnError=letter holds the caret until the expected character is typed", () => {
    const start = { typed: "", totalTyped: 0, totalErrors: 0 };
    const code = "ab\nc";
    const blocked = applyTyping(start, code, "ax", undefined, { stopOnError: "letter" });
    assert.deepEqual(blocked, { typed: "a", totalTyped: 2, totalErrors: 1 });
    const recovered = applyTyping(blocked, code, "b\nc", undefined, { stopOnError: "letter" });
    assert.deepEqual(recovered, { typed: "ab\nc", totalTyped: 5, totalErrors: 1 });
});
