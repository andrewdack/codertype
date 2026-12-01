import { cn } from "@/lib/utils";

const WIDTHS = {
    /** auth forms */
    narrow: "max-w-sm",
    /** about, leaderboard, account, settings */
    default: "max-w-4xl",
    /** typing test; matches navbar/footer */
    wide: "max-w-360",
} as const;

/** Standard <main> for every route: shared max-width, padding and vertical rhythm. */
export function PageShell({
    width = "default",
    center = false,
    className,
    children,
}: {
    width?: keyof typeof WIDTHS;
    /** Vertically centre the content (auth pages). */
    center?: boolean;
    className?: string;
    children: React.ReactNode;
}) {
    return (
        <main className={cn("flex w-full flex-1 justify-center px-4 py-8 sm:px-6 sm:py-10 md:px-8", center && "items-center")}>
            <div className={cn("flex w-full min-w-0 flex-col gap-8", WIDTHS[width], className)}>{children}</div>
        </main>
    );
}

/** One h1 per page: accent title + muted subtitle. */
export function PageHeader({
    title,
    subtitle,
    actions,
    className,
}: {
    title: React.ReactNode;
    subtitle?: React.ReactNode;
    /** Right-aligned controls, e.g. a SegmentedControl. */
    actions?: React.ReactNode;
    className?: string;
}) {
    return (
        <header className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
            <div className="flex min-w-0 flex-col gap-1">
                <h1 className="text-3xl font-bold text-vscode-blue">{title}</h1>
                {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
            </div>
            {actions && <div className="flex shrink-0 items-center gap-3">{actions}</div>}
        </header>
    );
}

/** Titled block inside a page. Heading is a small muted h2. */
export function Section({
    title,
    description,
    actions,
    id,
    className,
    children,
}: {
    title?: React.ReactNode;
    description?: React.ReactNode;
    actions?: React.ReactNode;
    id?: string;
    className?: string;
    children: React.ReactNode;
}) {
    const headingId = id ? `${id}-heading` : undefined;
    return (
        <section id={id} aria-labelledby={title ? headingId : undefined} className={cn("flex w-full flex-col gap-3", className)}>
            {(title || actions) && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-col gap-1">
                        {title && <SectionHeading id={headingId}>{title}</SectionHeading>}
                        {description && <p className="text-xs text-muted-foreground">{description}</p>}
                    </div>
                    {actions}
                </div>
            )}
            {children}
        </section>
    );
}

export function SectionHeading({ id, className, children }: { id?: string; className?: string; children: React.ReactNode }) {
    return <h2 id={id} className={cn("text-sm text-muted-foreground", className)}>{children}</h2>;
}
