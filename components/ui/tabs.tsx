"use client";

import { Tabs as TabsPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

/** Radix tabs styled like PillGroup: bg-card strip, active tab = accent text. */
export const Tabs = TabsPrimitive.Root;

export function TabsList({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.List>) {
    return (
        <TabsPrimitive.List
            className={cn("inline-flex flex-wrap items-center gap-x-3 gap-y-1 self-start rounded-md bg-card px-3 py-1.5 text-sm text-muted-foreground", className)}
            {...props}
        />
    );
}

export function TabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
    return (
        <TabsPrimitive.Trigger
            className={cn("rounded px-2 py-0.5 transition-colors hover:text-foreground data-[state=active]:text-vscode-blue", className)}
            {...props}
        />
    );
}

export function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
    return <TabsPrimitive.Content className={cn("outline-none", className)} {...props} />;
}
