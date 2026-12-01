"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import AuthCallbackError from "@/components/AuthCallbackError";
import { requestPasswordReset } from "@/lib/supabase/auth";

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
        <main className="flex flex-1 w-full items-center justify-center px-4 py-8">
            <div className="flex w-full max-w-sm flex-col gap-5">
                <h1 className="text-3xl font-bold text-vscode-blue">reset password</h1>
                {sent ? (
                    <p role="status" className="text-sm text-foreground">If an account exists for this email, a reset link is on its way. Open it in this browser.</p>
                ) : (
                    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                        <AuthCallbackError message="This reset link couldn’t be opened. Request a new one below and open it in this browser." />
                        <label htmlFor="recovery-email" className="text-xs text-foreground">email</label>
                        <input
                            id="recovery-email"
                            name="email"
                            type="email"
                            autoComplete="email"
                            required
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            className="rounded-lg bg-card px-4 py-3 text-sm text-foreground focus-visible:outline-vscode-blue"
                        />
                        {error && <p role="alert" className="text-sm text-destructive">Couldn’t send a reset link. Try again.</p>}
                        <button type="submit" disabled={pending} className="cursor-pointer rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
                            {pending ? "sending…" : "send reset link"}
                        </button>
                    </form>
                )}
                <Link href="/signin" className="self-start text-sm text-foreground underline hover:text-vscode-blue">back to sign in</Link>
            </div>
        </main>
    );
}
