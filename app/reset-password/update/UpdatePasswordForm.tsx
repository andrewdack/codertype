"use client";

import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";

export default function UpdatePasswordForm() {
    const router = useRouter();
    const [password, setPassword] = useState("");
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setPending(true);
        setError(null);
        try {
            const { error } = await supabase.auth.updateUser({ password });
            if (error) {
                setError(error.message);
                return;
            }
            router.replace("/account");
        } catch {
            setError("Couldn’t update your password. Try again.");
        } finally {
            setPending(false);
        }
    }

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <label htmlFor="new-password" className="text-xs text-foreground">new password</label>
            <input
                id="new-password"
                name="password"
                type="password"
                autoComplete="new-password"
                aria-describedby="new-password-hint"
                required
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="rounded-lg bg-card px-4 py-3 text-sm text-foreground focus-visible:outline-vscode-blue"
            />
            <p id="new-password-hint" className="text-xs text-foreground">Use at least 8 characters.</p>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <button type="submit" disabled={pending} className="cursor-pointer rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
                {pending ? "updating…" : "update password"}
            </button>
        </form>
    );
}
