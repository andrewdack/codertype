import { useId } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
    return (
        <input
            data-slot="input"
            className={cn(
                "w-full rounded-lg bg-card px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground disabled:opacity-50 aria-invalid:outline aria-invalid:outline-destructive",
                className,
            )}
            {...props}
        />
    );
}

/** Label + input + optional hint/error. Pass any <input> props. */
export function TextField({
    label,
    hint,
    error,
    id,
    className,
    ...props
}: React.ComponentProps<"input"> & {
    label: React.ReactNode;
    hint?: React.ReactNode;
    error?: React.ReactNode;
}) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const hintId = hint ? `${inputId}-hint` : undefined;
    const errorId = error ? `${inputId}-error` : undefined;
    return (
        <div className={cn("flex flex-col gap-1.5", className)}>
            <label htmlFor={inputId} className="text-xs text-foreground">{label}</label>
            <Input
                id={inputId}
                aria-invalid={error ? true : undefined}
                aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
                {...props}
            />
            {hint && <p id={hintId} className="text-xs text-muted-foreground">{hint}</p>}
            {error && <p id={errorId} role="alert" className="text-xs text-destructive">{error}</p>}
        </div>
    );
}
