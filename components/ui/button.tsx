import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
    "inline-flex shrink-0 items-center justify-center whitespace-nowrap transition-colors select-none disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
    {
        variants: {
            variant: {
                // light-grey filled CTA; never accent-filled
                primary: "rounded-lg bg-primary font-semibold text-primary-foreground hover:bg-primary/90",
                // bg-card surface, e.g. oauth buttons
                secondary: "rounded-lg bg-card font-medium text-foreground hover:bg-muted",
                // icon / text buttons without a surface (restart, nav, menus)
                ghost: "rounded text-muted-foreground hover:text-foreground",
                // inline text action inside copy
                link: "text-foreground underline underline-offset-2 hover:text-vscode-blue",
                destructive: "rounded-lg bg-destructive/15 font-semibold text-destructive hover:bg-destructive/25",
            },
            size: {
                default: "gap-3 px-4 py-3 text-base",
                sm: "gap-2 px-3 py-1.5 text-sm",
                icon: "p-2 [&_svg:not([class*='size-'])]:size-5",
                inline: "p-0 text-inherit",
            },
        },
        compoundVariants: [
            { variant: "link", size: "default", className: "p-0 text-sm" },
        ],
        defaultVariants: {
            variant: "primary",
            size: "default",
        },
    },
);

type ButtonProps = React.ComponentProps<"button"> &
    VariantProps<typeof buttonVariants> & {
        /** Render the child (e.g. next/link) with button styles. */
        asChild?: boolean;
    };

function Button({ className, variant, size, asChild = false, type, ...props }: ButtonProps) {
    const Comp = asChild ? Slot.Root : "button";
    return (
        <Comp
            data-slot="button"
            type={asChild ? undefined : (type ?? "button")}
            className={cn(buttonVariants({ variant, size, className }))}
            {...props}
        />
    );
}

export { Button, buttonVariants, type ButtonProps };
