import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, PageShell, Section } from "@/components/ui/page-shell";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { formatAccuracy, formatDate, formatWpm, languageLabel } from "@/lib/format";

export const metadata: Metadata = { title: "account" };

type UserStats = {
    tests_completed: number;
    avg_wpm: number | null;
    best_wpm: number | null;
    avg_accuracy: number | null;
};

export default async function Account() {
    const supabase = await createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        redirect("/signin");
    }

    const [profileResponse, statsResponse, resultsResponse] = await Promise.all([
        supabase.from("profiles").select("username").eq("id", user.id).maybeSingle(),
        supabase.rpc("codertype_user_stats"),
        supabase.from("results")
            .select("id, language, wpm, accuracy, created_at")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .limit(5),
    ]);
    const stats = (statsResponse.data as UserStats[] | null)?.[0];
    const statCards = [
        { label: "tests completed", value: stats?.tests_completed ?? 0 },
        { label: "avg wpm", value: formatWpm(stats?.avg_wpm) },
        { label: "best wpm", value: formatWpm(stats?.best_wpm), accent: true },
        { label: "avg accuracy", value: formatAccuracy(stats?.avg_accuracy) },
    ];
    const recentResults = resultsResponse.data ?? [];

    return (
        <PageShell>
            <PageHeader
                title={profileResponse.data?.username ?? user.email ?? "your account"}
                subtitle={`member since ${formatDate(user.created_at, { month: "long", year: "numeric" })}`}
            />

            <Section title="stats" id="stats">
                {statsResponse.error ? (
                    <ErrorState message="couldn’t load your stats" />
                ) : (
                    <StatGrid>
                        {statCards.map(({ label, value, accent }) => (
                            <StatCard key={label} label={label} value={value} accent={accent} />
                        ))}
                    </StatGrid>
                )}
            </Section>

            <Section title="recent results" id="recent-results">
                {resultsResponse.error ? (
                    <ErrorState message="couldn’t load your recent results" />
                ) : recentResults.length === 0 ? (
                    <EmptyState title="no results yet" description="your saved typing tests will appear here" />
                ) : (
                    <ul className="flex flex-col gap-px overflow-hidden rounded-lg">
                        {recentResults.map((result) => (
                            <li key={result.id} className="grid grid-cols-2 sm:grid-cols-4 items-center gap-2 bg-card px-4 py-3 text-sm">
                                <span className="text-foreground">{languageLabel(result.language)}</span>
                                <span className="tabular-nums text-vscode-blue">{formatWpm(result.wpm)} wpm</span>
                                <span className="tabular-nums text-foreground">{formatAccuracy(result.accuracy)}</span>
                                <time dateTime={result.created_at} className="text-xs tabular-nums text-muted-foreground">
                                    {formatDate(result.created_at)}
                                </time>
                            </li>
                        ))}
                    </ul>
                )}
            </Section>
        </PageShell>
    );
}
