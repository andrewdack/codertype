export type Typing = {
    typed: string;
    totalTyped: number;
    totalErrors: number;
};

export type TypingOptions = {
    stopOnError?: "off" | "letter";
};

export function applyTyping(
    typing: Typing,
    code: string,
    characters: string,
    closingPairs?: Map<number, number>,
    options?: TypingOptions,
): Typing {
    let { typed, totalTyped, totalErrors } = typing;
    const stopOnError = options?.stopOnError === "letter";
    for (const character of characters.split("")) {
        if (typed.length >= code.length) break;
        // Only Enter moves to the next line; other keys at a line end count as errors.
        if (code[typed.length] === "\n" && character !== "\n") {
            totalTyped++;
            totalErrors++;
            continue;
        }
        const correct = character === code[typed.length];
        if (!correct && stopOnError) {
            totalTyped++;
            totalErrors++;
            continue;
        }
        typed += character;
        totalTyped++;
        if (!correct) totalErrors++;

        // Indentation and blank lines are supplied by the editor.
        while (code[typed.length] === "\t" ||
            (code[typed.length] === "\n" && code[typed.length - 1] === "\n")) {
            typed += code[typed.length];
        }

        if (correct && closingPairs) {
            let opening = closingPairs.get(typed.length);
            while (opening !== undefined && typed[opening] === code[opening]) {
                typed += code[typed.length];
                opening = closingPairs.get(typed.length);
            }
        }
    }
    return { typed, totalTyped, totalErrors };
}
