import { cn } from "@/lib/utils";
import { Button } from "./button";

const base = "flex flex-col items-center justify-center gap-2 py-6 text-center text-sm";

/** Muted single-line status, e.g. "loading…". */
export function LoadingState({ children = "loading…", className }: { children?: React.ReactNode; className?: string }) {
    return <p role="status" className={cn(base, "text-muted-foreground", className)}>{children}</p>;
}

/** Nothing to show yet. Optional action (a link or button) below the message. */
export function EmptyState({
    title,
    description,
    action,
    className,
}: {
    title: React.ReactNode;
    description?: React.ReactNode;
    action?: React.ReactNode;
    className?: string;
}) {
    return (
        <div className={cn(base, "text-muted-foreground", className)}>
            <p className="text-foreground">{title}</p>
            {description && <p>{description}</p>}
            {action}
        </div>
    );
}

/** Failed load or action. Pass onRetry to show a retry button. */
export function ErrorState({
    message = "something went wrong",
    onRetry,
    retryLabel = "retry",
    className,
}: {
    message?: React.ReactNode;
    onRetry?: () => void;
    retryLabel?: string;
    className?: string;
}) {
    return (
        <div className={cn(base, "sm:flex-row sm:gap-3", className)}>
            <p role="alert" className="text-destructive">{message}</p>
            {onRetry && <Button variant="link" onClick={onRetry}>{retryLabel}</Button>}
        </div>
    );
}
