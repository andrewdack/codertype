import Link from "next/link";
import { cn } from "@/lib/utils";

/** Inline link in copy: foreground, accent on hover. `subtle` drops the underline. */
export function TextLink({
    className,
    subtle = false,
    ...props
}: React.ComponentProps<typeof Link> & { subtle?: boolean }) {
    return (
        <Link
            className={cn(
                "text-foreground transition-colors hover:text-vscode-blue",
                !subtle && "underline underline-offset-2",
                className,
            )}
            {...props}
        />
    );
}
