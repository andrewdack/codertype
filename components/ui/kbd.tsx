import { cn } from "@/lib/utils";

/** Keyboard key chip for shortcut hints: <Kbd>tab</Kbd> + <Kbd>enter</Kbd>. */
export function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
    return (
        <kbd
            className={cn("rounded bg-muted px-1.5 py-0.5 font-mono text-[0.7rem] leading-none text-foreground", className)}
            {...props}
        />
    );
}
