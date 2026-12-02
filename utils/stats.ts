// calculation for the stats shown at the end of the test
export function calculateAccuracyPercentage(errors: number, total: number) {
    if (total > 0) {
        const correct = total - errors;
        const accuracy = (correct / total) * 100
        return accuracy;
    }
    return 0;
}

export function calculateRawWPM(totalTyped: number, milliseconds: number) {
    const minutes = milliseconds / 60000;

    // number of words in a character by default
    const wordLengthConstant = 5;
    let wpm = 0
    if (minutes > 0) {
        wpm = (totalTyped / wordLengthConstant) / minutes;
    }
    return wpm;
}

export function calculateAdjustedWPM(rawwpm: number, accuracyPercent: number) {
    const adjusted = rawwpm * (accuracyPercent / 100);
    return adjusted;
}