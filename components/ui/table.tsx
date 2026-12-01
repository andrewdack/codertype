import { cn } from "@/lib/utils";

/**
 * Data table styling. Rows are bg-card separated by a hairline; numbers use
 * tabular-nums and are right-aligned via `numeric`.
 */
export function Table({ className, caption, children, ...props }: React.ComponentProps<"table"> & { caption?: string }) {
    return (
        <table className={cn("w-full table-fixed text-left text-sm", className)} {...props}>
            {caption && <caption className="sr-only">{caption}</caption>}
            {children}
        </table>
    );
}

export function TableHead({ className, ...props }: React.ComponentProps<"thead">) {
    return <thead className={cn("text-xs text-muted-foreground", className)} {...props} />;
}

export function TableBody(props: React.ComponentProps<"tbody">) {
    return <tbody {...props} />;
}

export function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
    return <tr className={cn("border-t border-border bg-card", className)} {...props} />;
}

export function TableHeaderCell({ className, numeric, ...props }: React.ComponentProps<"th"> & { numeric?: boolean }) {
    return <th scope="col" className={cn("px-2 py-2 font-normal", numeric && "text-right", className)} {...props} />;
}

export function TableCell({ className, numeric, ...props }: React.ComponentProps<"td"> & { numeric?: boolean }) {
    return <td className={cn("px-2 py-3", numeric && "text-right tabular-nums", className)} {...props} />;
}
