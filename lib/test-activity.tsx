"use client";

import { createContext, useContext, useEffect, useState } from "react";

// Lets the typing page tell layout chrome (navbar, footer) that a test is running.
const TestActivityContext = createContext<{ running: boolean; setRunning: (running: boolean) => void }>({
    running: false,
    setRunning: () => {},
});

export function TestActivityProvider({ children }: { children: React.ReactNode }) {
    const [running, setRunning] = useState(false);
    return <TestActivityContext.Provider value={{ running, setRunning }}>{children}</TestActivityContext.Provider>;
}

/** True while a typing test is in progress. Chrome should dim/hide itself. */
export function useTestRunning() {
    return useContext(TestActivityContext).running;
}

/** Call from the typing page with `state === "run"`. Resets on unmount. */
export function useReportTestRunning(running: boolean) {
    const { setRunning } = useContext(TestActivityContext);
    useEffect(() => {
        setRunning(running);
        return () => setRunning(false);
    }, [running, setRunning]);
}
