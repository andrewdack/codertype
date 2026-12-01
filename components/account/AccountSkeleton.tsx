import { PageShell } from "@/components/ui/page-shell";
import { Skeleton, SkeletonRows } from "@/components/ui/skeleton";

function SectionSkeleton({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex flex-col gap-3">
            <Skeleton className="h-4 w-28" />
            {children}
        </div>
    );
}

/** Mirrors the loaded /account layout to avoid layout shift. */
export function AccountSkeletonContent() {
    return (
        <>
            <div role="status" aria-label="loading your account" className="flex items-center gap-4">
                <Skeleton className="size-14 rounded-full" />
                <div className="flex flex-col gap-2">
                    <Skeleton className="h-8 w-48" />
                    <Skeleton className="h-4 w-36" />
                </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {Array.from({ length: 8 }, (_, index) => <Skeleton key={index} className="h-[84px] rounded-lg" />)}
            </div>
            <SectionSkeleton>
                <div className="grid gap-3 sm:grid-cols-[4fr_3fr]">
                    <Skeleton className="h-32 rounded-lg" />
                    <Skeleton className="h-32 rounded-lg" />
                </div>
            </SectionSkeleton>
            <SectionSkeleton><Skeleton className="h-64 rounded-lg" /></SectionSkeleton>
            <SectionSkeleton><Skeleton className="h-36 rounded-lg" /></SectionSkeleton>
            <SectionSkeleton><SkeletonRows rows={6} /></SectionSkeleton>
        </>
    );
}

export function AccountSkeleton() {
    return (
        <PageShell>
            <AccountSkeletonContent />
        </PageShell>
    );
}
