"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { PageShell, Section } from "@/components/ui/page-shell";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { TextLink } from "@/components/ui/text-link";
import { fetchAccountProfile, fetchAccountResults, type AccountProfile, type AccountResult } from "@/lib/supabase/account";
import { AccountSettings } from "./AccountSettings";
import { AccountSkeletonContent } from "./AccountSkeleton";
import { ActivityHeatmap } from "./ActivityHeatmap";
import { LanguageBreakdown } from "./LanguageBreakdown";
import { OverviewStats } from "./OverviewStats";
import { PersonalBests } from "./PersonalBests";
import { ProfileHeader } from "./ProfileHeader";
import { ProgressChart } from "./ProgressChart";
import { ResultHistory } from "./ResultHistory";
import { summarize } from "./stats";

type Loaded = {
    attempt: number;
    profile: AccountProfile | null;
    results?: AccountResult[];
    truncated: boolean;
};

export function AccountView({ userId, email, createdAt }: { userId: string; email: string | null; createdAt: string }) {
    const [attempt, setAttempt] = useState(0);
    const [loaded, setLoaded] = useState<Loaded>();
    const [renamed, setRenamed] = useState<string>();
    const current = loaded?.attempt === attempt ? loaded : undefined;

    useEffect(() => {
        let active = true;
        Promise.allSettled([fetchAccountProfile(userId), fetchAccountResults(userId)]).then(([profile, results]) => {
            if (!active) return;
            setLoaded({
                attempt,
                profile: profile.status === "fulfilled" ? profile.value : null,
                results: results.status === "fulfilled" ? results.value.results : undefined,
                truncated: results.status === "fulfilled" && results.value.truncated,
            });
        });
        return () => { active = false; };
    }, [userId, attempt]);

    const results = current?.results;
    const summary = useMemo(() => summarize(results ?? []), [results]);
    const reload = () => setAttempt((value) => value + 1);

    if (!current) {
        return (
            <PageShell>
                <AccountSkeletonContent />
            </PageShell>
        );
    }

    const username = renamed ?? current.profile?.username ?? null;

    return (
        <PageShell>
            <ProfileHeader username={username ?? "your account"} joined={current.profile?.created_at ?? createdAt} />

            {!results ? (
                <ErrorState message="couldn’t load your results" onRetry={reload} />
            ) : results.length === 0 ? (
                <>
                    <OverviewStats summary={summary} testsStarted={current.profile?.tests_started ?? null} />
                    <Section title="results" id="results">
                        <EmptyState
                            className="rounded-lg bg-card py-10"
                            title="no results yet"
                            description="finish a test while signed in and your stats, personal bests and history show up here"
                            action={
                                <div className="mt-2 flex flex-wrap items-center justify-center gap-4">
                                    <Button asChild size="sm"><Link href="/">start a test</Link></Button>
                                    <TextLink href="/leaderboard" className="text-sm">view the leaderboard</TextLink>
                                </div>
                            }
                        />
                    </Section>
                </>
            ) : (
                <>
                    <OverviewStats summary={summary} testsStarted={current.profile?.tests_started ?? null} />
                    <PersonalBests results={results} />
                    <ProgressChart results={results} />
                    <ActivityHeatmap results={results} />
                    <LanguageBreakdown results={results} />
                    <ResultHistory results={results} truncated={current.truncated} />
                </>
            )}

            <AccountSettings
                username={username}
                email={email}
                resultCount={results?.length ?? 0}
                onUsernameChange={setRenamed}
                onResultsDeleted={reload}
            />
        </PageShell>
    );
}
