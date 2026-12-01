"use client";

import { Switch } from "radix-ui";
import { cn } from "@/lib/utils";

/** On/off switch. Checked track uses the accent. Label it with aria-label or a <label htmlFor>. */
export function Toggle({ className, ...props }: React.ComponentProps<typeof Switch.Root>) {
    return (
        <Switch.Root
            className={cn(
                "inline-flex h-5 w-9 shrink-0 items-center rounded-full bg-muted p-0.5 transition-colors data-[state=checked]:bg-vscode-blue disabled:opacity-50",
                className,
            )}
            {...props}
        >
            <Switch.Thumb className="block size-4 rounded-full bg-foreground transition-transform data-[state=checked]:translate-x-4" />
        </Switch.Root>
    );
}
