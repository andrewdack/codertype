import { Suspense } from "react";
import { LeaderboardView } from "@/components/leaderboard/LeaderboardView";

export default function LeaderboardPage() {
    // useSearchParams needs a Suspense boundary to prerender
    return (
        <Suspense>
            <LeaderboardView />
        </Suspense>
    );
}
