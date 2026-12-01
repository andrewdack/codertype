import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { PageShell } from "@/components/ui/page-shell";
import Link from "next/link";

export const metadata: Metadata = { title: "404" };

export default function NotFound() {
    return (
        <PageShell width="narrow" center className="items-center text-center">
            <div className="flex flex-col items-center gap-3">
                <p aria-hidden className="text-8xl font-bold leading-none text-faint">404</p>
                <h1 className="text-xl font-bold text-vscode-blue">page not found</h1>
                <p className="text-sm text-muted-foreground">
                    this route doesn’t exist. maybe it was a typo, which happens to the best of us.
                </p>
            </div>
            <Button asChild variant="secondary">
                <Link href="/">back to the test</Link>
            </Button>
        </PageShell>
    );
}
