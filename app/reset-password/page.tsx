"use client";

import { type FormEvent, useState } from "react";
import AuthCallbackError from "@/components/AuthCallbackError";
import { requestPasswordReset } from "@/lib/supabase/auth";
import { PageHeader, PageShell } from "@/components/ui/page-shell";
import { TextField } from "@/components/ui/text-field";
import { Button } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";

export default function ResetPasswordPage() {
    const [email, setEmail] = useState("");
    const [pending, setPending] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setPending(true);
        setError(false);
        try {
            const { error } = await requestPasswordReset(email.trim());
            if (error) throw error;
            setSent(true);
        } catch {
            setError(true);
        } finally {
            setPending(false);
        }
    }

    return (
        <PageShell width="narrow" center className="gap-5">
            <PageHeader title="reset password" subtitle="we’ll email you a link to choose a new one" />
            {sent ? (
                <p role="status" className="text-sm text-foreground">if an account exists for this email, a reset link is on its way. open it in this browser.</p>
            ) : (
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <AuthCallbackError message="this reset link couldn’t be opened. request a new one below and open it in this browser." />
                    <TextField
                        id="recovery-email"
                        label="email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        placeholder="you@example.com"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                    />
                    {error && <p role="alert" className="text-sm text-destructive">couldn’t send a reset link. try again.</p>}
                    <Button type="submit" disabled={pending} className="mt-1">
                        {pending ? "sending…" : "send reset link"}
                    </Button>
                </form>
            )}
            <TextLink href="/signin" className="self-start text-sm">back to sign in</TextLink>
        </PageShell>
    );
}
