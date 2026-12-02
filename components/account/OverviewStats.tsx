import { formatAccuracy, formatWpm } from "@/lib/format";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { formatClock } from "@/lib/results";
import type { Summary } from "./stats";

export function OverviewStats({ summary, testsStarted }: { summary: Summary; testsStarted: number | null }) {
    // tests_started only counts runs since the counter existed, so never show fewer starts than completions
    const started = testsStarted == null ? null : Math.max(testsStarted, summary.testsCompleted);
    const completion = started ? `${Math.round((summary.testsCompleted / started) * 100)}% completed` : undefined;
    return (
        <div className="flex flex-col gap-3">
            <StatGrid>
                <StatCard label="tests started" value={started ?? "—"} sub={started == null ? "not tracked yet" : completion} />
                <StatCard label="tests completed" value={summary.testsCompleted} />
                <StatCard label="time typing" value={formatClock(summary.timeTypingSeconds)} />
                <StatCard label="highest wpm" value={formatWpm(summary.highestWpm)} accent />
            </StatGrid>
            <StatGrid>
                <StatCard label="average wpm" value={formatWpm(summary.averageWpm)} />
                <StatCard label="average (last 10)" value={formatWpm(summary.averageLast10Wpm)} />
                <StatCard label="highest accuracy" value={formatAccuracy(summary.highestAccuracy)} />
                <StatCard label="average accuracy" value={formatAccuracy(summary.averageAccuracy)} />
            </StatGrid>
        </div>
    );
}
