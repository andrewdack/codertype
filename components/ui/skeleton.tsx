import { cn } from "@/lib/utils";

/** Pulsing placeholder block. Size it with className (h-*, w-*). */
export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
    return <div aria-hidden className={cn("animate-pulse rounded-md bg-card", className)} {...props} />;
}

/** `rows` stacked skeleton lines, e.g. for a loading table. */
export function SkeletonRows({ rows = 5, className }: { rows?: number; className?: string }) {
    return (
        <div role="status" aria-label="loading" className={cn("flex flex-col gap-1", className)}>
            {Array.from({ length: rows }, (_, index) => <Skeleton key={index} className="h-11 w-full rounded-none" />)}
        </div>
    );
}
