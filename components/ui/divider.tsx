import { cn } from "@/lib/utils";

/** Horizontal rule, optionally with a centred label ("or"). */
export function Divider({ label, className }: { label?: React.ReactNode; className?: string }) {
    if (!label) return <hr className={cn("border-border", className)} />;
    return (
        <div role="separator" className={cn("flex items-center gap-4 text-sm text-muted-foreground", className)}>
            <span className="h-px flex-1 bg-border" />
            <span>{label}</span>
            <span className="h-px flex-1 bg-border" />
        </div>
    );
}
