"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { recordLocalBest, storePendingResult, type ResultPayload } from "@/lib/results";

export type SaveStatus = "saving" | "guest" | "saved" | "failed" | "invalid";

export async function postResult(payload: ResultPayload, accessToken: string) {
    return fetch("/api/py/results", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(payload),
    });
}

/** The signed-in user's best wpm for this language + mode, excluding this run. Null if none or unavailable. */
async function fetchPreviousBest(userId: string, payload: ResultPayload): Promise<number | null> {
    const { data, error } = await supabase
        .from("results")
        .select("wpm")
        .eq("user_id", userId)
        .eq("language", payload.language)
        .eq("mode", payload.mode)
        .or(`run_id.is.null,run_id.neq.${payload.run_id}`)
        .order("wpm", { ascending: false })
        .limit(1);
    const wpm = data?.[0]?.wpm;
    return error || typeof wpm !== "number" ? null : wpm;
}

/**
 * Saves a finished run for signed-in users and looks up their previous best.
 * Guests get a local best and a pending copy that is saved after sign-in.
 */
export function useSaveResult(payload: ResultPayload, invalid: boolean) {
    const { wpm, accuracy, language, mode, duration, run_id: runId } = payload;
    const userId = useRef<string>(null);
    const previousBest = useRef<number | null>(undefined);
    const [attempt, setAttempt] = useState(0);
    const [outcome, setOutcome] = useState<{
        attempt: number;
        status: Exclude<SaveStatus, "saving" | "invalid">;
        previousWpm: number | null;
    }>();

    useEffect(() => {
        if (invalid) return;
        let active = true;
        const result = { wpm, accuracy, language, mode, duration, run_id: runId };
        async function save() {
            try {
                const { data: { session }, error } = await supabase.auth.getSession();
                if (!active) return;
                if (error || (userId.current && userId.current !== session?.user.id)) {
                    throw new Error("score session unavailable");
                }
                if (!session) {
                    const { previousWpm } = recordLocalBest(localStorage, { language, mode, wpm, accuracy, runId });
                    storePendingResult(sessionStorage, result, Date.now());
                    setOutcome({ attempt, status: "guest", previousWpm });
                    return;
                }
                userId.current = session.user.id;
                if (previousBest.current === undefined) {
                    previousBest.current = await fetchPreviousBest(session.user.id, result).catch(() => null);
                }
                const response = await postResult(result, session.access_token);
                if (!response.ok) throw new Error("could not save result");
                if (active) setOutcome({ attempt, status: "saved", previousWpm: previousBest.current });
            } catch {
                if (active) setOutcome({ attempt, status: "failed", previousWpm: previousBest.current ?? null });
            }
        }
        void save();
        return () => { active = false; };
    }, [attempt, invalid, wpm, accuracy, language, mode, duration, runId]);

    const current = outcome?.attempt === attempt ? outcome : undefined;
    return {
        status: (invalid ? "invalid" : current?.status ?? "saving") as SaveStatus,
        previousWpm: current?.previousWpm ?? null,
        retry: () => setAttempt((value) => value + 1),
    };
}
