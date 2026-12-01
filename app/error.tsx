"use client";

import { Button } from "@/components/ui/button";
import { PageShell } from "@/components/ui/page-shell";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
    return (
        <PageShell width="narrow" center className="items-center text-center">
            <div className="flex flex-col items-center gap-3">
                <h1 className="text-xl font-bold text-vscode-blue">something went wrong</h1>
                <p role="alert" className="text-sm text-muted-foreground">
                    an unexpected error broke this page. try again, or head back to the test.
                </p>
            </div>
            <div className="flex gap-3">
                <Button variant="secondary" onClick={reset}>try again</Button>
                <Button variant="ghost" onClick={() => window.location.assign("/")}>back to the test</Button>
            </div>
        </PageShell>
    );
}
