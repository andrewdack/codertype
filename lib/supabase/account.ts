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
    /** null until migration 20261201000100 adds the counter */
    tests_started: number | null;
};

const PAGE_SIZE = 1000;
/** Upper bound on rows loaded for stats and history. */
export const RESULT_LIMIT = 10000;

export async function fetchAccountProfile(userId: string): Promise<AccountProfile | null> {
    // select("*") keeps working whether or not the tests_started column exists yet
    const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const row = data as Record<string, unknown>;
    return {
        username: typeof row.username === "string" ? row.username : null,
        created_at: typeof row.created_at === "string" ? row.created_at : null,
        tests_started: typeof row.tests_started === "number" ? row.tests_started : null,
    };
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

export type AccountActionError = "invalid" | "taken" | "unavailable" | "failed";

function actionError(error: { code?: string } | null): AccountActionError {
    switch (error?.code) {
        case "22023": return "invalid";
        case "23505": return "taken";
        // function missing: the account migration hasn't been applied yet
        case "PGRST202":
        case "42883": return "unavailable";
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

let testStartSupported: Promise<boolean> | null = null;

/** The counter column and RPC ship in the same migration; probe the column so a missing RPC never 404s. */
function hasTestStartCounter(userId: string): Promise<boolean> {
    testStartSupported ??= fetchAccountProfile(userId)
        .then((profile) => profile?.tests_started != null)
        .catch(() => false);
    return testStartSupported;
}

/** Bumps profiles.tests_started for a signed-in user. Best-effort; skipped until the migration is applied. */
export async function recordTestStart(): Promise<void> {
    try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session || !(await hasTestStartCounter(session.user.id))) return;
        const { error } = await supabase.rpc("codertype_record_test_start");
        if (error && actionError(error) === "unavailable") testStartSupported = Promise.resolve(false);
    } catch {
        // counter is best-effort
    }
}
