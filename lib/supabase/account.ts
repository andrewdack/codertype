import { supabase } from "./client";

// Browser-side account queries. RLS limits every read to the signed-in user.

export type AccountResult = {
    id: string;
    wpm: number;
    accuracy: number;
    language: string;
    mode: string;
    duration: number;
    created_at: string;
};

export type AccountProfile = {
    username: string | null;
    created_at: string | null;
    tests_started: number;
};

const PAGE_SIZE = 1000;
/** Upper bound on rows loaded for stats and history. */
export const RESULT_LIMIT = 10000;

export async function fetchAccountProfile(userId: string): Promise<AccountProfile | null> {
    const { data, error } = await supabase
        .from("profiles")
        .select("username, created_at, tests_started")
        .eq("id", userId)
        .maybeSingle();
    if (error) throw error;
    return data ? { ...data, tests_started: Number(data.tests_started) } : null;
}

/** All of the user's results, newest first, up to RESULT_LIMIT. */
export async function fetchAccountResults(userId: string): Promise<{ results: AccountResult[]; truncated: boolean }> {
    const results: AccountResult[] = [];
    for (let from = 0; from < RESULT_LIMIT; from += PAGE_SIZE) {
        const { data, error } = await supabase
            .from("results")
            .select("id, wpm, accuracy, language, mode, duration, created_at")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .range(from, from + PAGE_SIZE - 1);
        if (error) throw error;
        const page = (data ?? []) as AccountResult[];
        results.push(...page.map((row) => ({ ...row, wpm: Number(row.wpm), accuracy: Number(row.accuracy), duration: Number(row.duration) })));
        if (page.length < PAGE_SIZE) return { results, truncated: false };
    }
    return { results, truncated: true };
}

export type AccountActionError = "invalid" | "taken" | "failed";

function actionError(error: { code?: string } | null): AccountActionError {
    switch (error?.code) {
        case "22023": return "invalid";
        case "23505": return "taken";
        default: return "failed";
    }
}

export async function updateUsername(username: string): Promise<{ username?: string; error?: AccountActionError }> {
    const { data, error } = await supabase.rpc("codertype_set_username", { new_username: username });
    if (error) return { error: actionError(error) };
    return { username: typeof data === "string" ? data : username };
}

export async function deleteAllResults(): Promise<{ deleted?: number; error?: AccountActionError }> {
    const { data, error } = await supabase.rpc("codertype_delete_my_results");
    if (error) return { error: actionError(error) };
    return { deleted: Number(data ?? 0) };
}

/** Bumps profiles.tests_started for a signed-in user. Best-effort. */
export async function recordTestStart(): Promise<void> {
    try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) await supabase.rpc("codertype_record_test_start");
    } catch {
        // counter is best-effort
    }
}
