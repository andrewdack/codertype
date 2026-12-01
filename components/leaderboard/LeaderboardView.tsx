"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LABELS } from "@/lib/languages";
import { Button } from "@/components/ui/button";
import { PageHeader, PageShell } from "@/components/ui/page-shell";
import { SkeletonRows } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { TextLink } from "@/components/ui/text-link";
import { LeaderboardFilters } from "./LeaderboardFilters";
import { LeaderboardPagination } from "./LeaderboardPagination";
import { LeaderboardTable, MY_ROW_ID, isMine } from "./LeaderboardTable";
import {
    TIMEFRAMES,
    TIMEFRAME_LABELS,
    formatCountdown,
    nextReset,
    pageCount,
    pageOfRank,
    parseBoardQuery,
    serializeBoardQuery,
    type BoardQuery,
} from "./query";
import { useAccessToken, useBoardPage, useMyRank, useNow } from "./use-leaderboard";

function boardTitle(query: BoardQuery) {
    return [
        TIMEFRAME_LABELS[query.timeframe],
        query.language ? LABELS[query.language] : "all languages",
        query.mode ?? "all modes",
    ].join(" · ");
}

export function LeaderboardView() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const query = parseBoardQuery(searchParams);
    const [attempt, setAttempt] = useState(0);
    // Daily/weekly appear once the API confirms the database supports them.
    const [supported, setSupported] = useState("all");
    const scrollToMine = useRef(false);
    const boardRef = useRef<HTMLElement>(null);

    const token = useAccessToken();
    const board = useBoardPage(query, attempt);
    const myRank = useMyRank(query, token, attempt);
    const now = useNow();

    const data = board.status === "ready" ? board.data : null;
    const mine = myRank?.status === "ready" ? myRank.data.entry : null;
    const timeframesFromApi = data?.timeframes.join();
    // remember the last answer so the tabs don't flicker while the next page loads
    if (timeframesFromApi && timeframesFromApi !== supported) setSupported(timeframesFromApi);
    const timeframes = TIMEFRAMES.filter((timeframe) => supported.split(",").includes(timeframe) || timeframe === query.timeframe);
    const unsupported = !!data && !data.timeframes.includes(query.timeframe);

    const navigate = useCallback((next: BoardQuery) => {
        const search = serializeBoardQuery(next);
        router.push(search ? `${pathname}?${search}` : pathname, { scroll: false });
    }, [pathname, router]);

    const changeFilters = (next: Partial<BoardQuery>) => navigate({ ...query, ...next, page: 1 });
    const goToPage = (page: number, scroll = false) => {
        navigate({ ...query, page });
        if (scroll) boardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    const myPage = mine ? pageOfRank(mine.rank, data?.page_size) : null;
    const jumpToMine = () => {
        if (myPage == null) return;
        scrollToMine.current = true;
        if (myPage === query.page) document.getElementById(MY_ROW_ID)?.scrollIntoView({ behavior: "smooth", block: "center" });
        else navigate({ ...query, page: myPage });
    };

    const mineOnPage = !!data && !!mine && data.entries.some((entry) => isMine(entry, mine));
    useEffect(() => {
        if (!mineOnPage || !scrollToMine.current) return;
        scrollToMine.current = false;
        document.getElementById(MY_ROW_ID)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, [mineOnPage, query.page]);

    const pages = pageCount(data?.total ?? null, data?.page_size);
    const hasNext = !!data && (pages == null ? data.entries.length === data.page_size : query.page < pages);
    const reset = now ? nextReset(query.timeframe, now) : null;
    const pagination = (label: string, scroll: boolean) => (
        <LeaderboardPagination
            label={label}
            page={query.page}
            pages={pages}
            hasNext={hasNext}
            myPage={myPage}
            onPage={(page) => goToPage(page, scroll)}
            onJump={jumpToMine}
        />
    );

    return (
        <PageShell width="wide" className="max-w-6xl">
            <PageHeader title="leaderboard" subtitle="best result per user, ranked by wpm then accuracy" />

            <div className="grid items-start gap-8 lg:grid-cols-[12rem_minmax(0,1fr)]">
                <LeaderboardFilters query={query} timeframes={timeframes} onChange={changeFilters} />

                <section ref={boardRef} aria-labelledby="board-title" className="flex min-w-0 scroll-mt-6 flex-col gap-4">
                    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-border pb-3">
                        <div className="flex min-w-0 flex-col gap-1">
                            <h2 id="board-title" className="text-lg text-foreground">{boardTitle(query)}</h2>
                            <p className="text-xs tabular-nums text-muted-foreground" role="status">
                                {reset && now ? `resets in ${formatCountdown(reset.getTime() - now.getTime())}` : "all-time best results"}
                                {data?.total != null && data.total > 0 && ` · ${data.total} ${data.total === 1 ? "typist" : "typists"}`}
                                {data && data.timeframes.length === 1 && " · top 100"}
                            </p>
                        </div>
                        {data && !unsupported && data.entries.length > 0 && pagination("leaderboard pages", false)}
                    </div>

                    {board.status === "loading" ? (
                        <SkeletonRows rows={10} className="[&>div]:h-14 [&>div]:rounded-lg" />
                    ) : board.status === "error" ? (
                        <ErrorState message="couldn’t load the leaderboard" onRetry={() => setAttempt((value) => value + 1)} />
                    ) : unsupported ? (
                        <EmptyState
                            title={`${TIMEFRAME_LABELS[query.timeframe]} boards aren’t live yet`}
                            description="check back soon"
                            action={<Button variant="link" onClick={() => changeFilters({ timeframe: "all" })}>view all-time</Button>}
                        />
                    ) : board.data.entries.length === 0 ? (
                        query.page > 1 ? (
                            <EmptyState
                                title="this page is empty"
                                action={<Button variant="link" onClick={() => goToPage(1)}>go to page 1</Button>}
                            />
                        ) : (
                            <EmptyState
                                title={query.timeframe === "all" ? "no one’s here yet" : `no results ${query.timeframe === "daily" ? "today" : "this week"} yet`}
                                description="be the first: finish a test while signed in"
                                action={<Button asChild variant="secondary" size="sm" className="mt-2"><Link href="/">take a test</Link></Button>}
                            />
                        )
                    ) : (
                        <>
                            <LeaderboardTable entries={board.data.entries} mine={mine} now={now} onJump={jumpToMine} />
                            {hasNext || query.page > 1 ? (
                                <div className="flex justify-end">{pagination("leaderboard pages, bottom", true)}</div>
                            ) : null}
                        </>
                    )}

                    {!unsupported && <MyRankNote token={token} status={myRank?.status} hasEntry={!!mine} />}
                </section>
            </div>
        </PageShell>
    );
}

function MyRankNote({ token, status, hasEntry }: {
    token: string | null | undefined;
    status: "loading" | "error" | "ready" | undefined;
    hasEntry: boolean;
}) {
    let note: React.ReactNode = null;
    if (token === null) {
        note = <><TextLink href="/signin">sign in</TextLink> to see your rank</>;
    } else if (status === "error") {
        note = "couldn’t load your rank";
    } else if (status === "ready" && !hasEntry) {
        note = <>you’re not on this board yet · <TextLink href="/">take a test</TextLink></>;
    }
    return (
        <p role="status" className="min-h-5 text-center text-xs text-muted-foreground">
            {note}
        </p>
    );
}
