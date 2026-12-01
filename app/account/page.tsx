import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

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
        { label: "avg wpm", value: stats?.avg_wpm?.toFixed(1) ?? "—" },
        { label: "best wpm", value: stats?.best_wpm?.toFixed(1) ?? "—" },
        { label: "avg accuracy", value: stats?.avg_accuracy == null ? "—" : `${stats.avg_accuracy.toFixed(1)}%` },
    ];
    const recentResults = resultsResponse.data ?? [];

    return (
        <main className="flex flex-col flex-1 items-center gap-8 px-4 sm:px-6 md:px-8 py-8 w-full max-w-360 mx-auto">
            <section className="flex flex-col items-center gap-3 w-full pt-8">
                <div className="flex flex-col items-center gap-1">
                    <h1 className="text-xl text-foreground">
                        {profileResponse.data?.username ?? user.email ?? "your account"}
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        member since{" "}
                        {new Date(user.created_at).toLocaleDateString("en-US", {
                            month: "long",
                            year: "numeric",
                            timeZone: "UTC",
                        })}
                    </p>
                </div>
            </section>

            <section className="w-full max-w-2xl">
                <h2 className="text-sm text-muted-foreground mb-3">stats</h2>
                {statsResponse.error ? (
                    <p className="text-sm text-destructive">Couldn’t load your stats.</p>
                ) : (
                    <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {statCards.map(({ label, value }) => (
                            <div key={label} className="flex flex-col-reverse gap-1 border border-border rounded-lg p-4">
                                <dt className="text-xs text-muted-foreground">{label}</dt>
                                <dd className="text-2xl text-foreground">{value}</dd>
                            </div>
                        ))}
                    </dl>
                )}
            </section>

            <section className="w-full max-w-2xl">
                <h2 className="text-sm text-muted-foreground mb-3">
                    recent results
                </h2>
                {resultsResponse.error ? (
                    <p className="text-sm text-destructive">Couldn’t load your recent results.</p>
                ) : recentResults.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Your saved typing tests will appear here.</p>
                ) : (
                    <ul className="divide-y divide-border border border-border rounded-lg">
                        {recentResults.map((result) => (
                            <li key={result.id} className="grid grid-cols-2 sm:grid-cols-4 items-center gap-2 px-4 py-3 text-sm">
                                <span className="text-foreground">{result.language}</span>
                                <span className="text-foreground">{result.wpm == null ? "—" : `${result.wpm.toFixed(1)} wpm`}</span>
                                <span className="text-foreground">{result.accuracy == null ? "—" : `${result.accuracy.toFixed(1)}%`}</span>
                                <time dateTime={result.created_at} className="text-foreground text-xs">
                                    {new Date(result.created_at).toLocaleDateString("en-US", { timeZone: "UTC" })}
                                </time>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </main>
    );
}
