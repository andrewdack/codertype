import { cn } from "@/lib/utils";

/** Label-over-value stat. Use inside <StatGrid> (a <dl>). */
export function StatCard({
    label,
    value,
    sub,
    accent = false,
    className,
}: {
    label: React.ReactNode;
    value: React.ReactNode;
    /** Small secondary line under the value. */
    sub?: React.ReactNode;
    /** Accent-coloured value for the headline number. */
    accent?: boolean;
    className?: string;
}) {
    return (
        <div className={cn("flex flex-col gap-1 rounded-lg bg-card p-4", className)}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className={cn("text-2xl tabular-nums", accent ? "font-bold text-vscode-blue" : "text-foreground")}>{value}</dd>
            {sub && <dd className="text-xs tabular-nums text-muted-foreground">{sub}</dd>}
        </div>
    );
}

export function StatGrid({ className, children }: { className?: string; children: React.ReactNode }) {
    return <dl className={cn("grid grid-cols-2 gap-3 sm:grid-cols-4", className)}>{children}</dl>;
}
