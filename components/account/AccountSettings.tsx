"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, TextField } from "@/components/ui/text-field";
import { Section } from "@/components/ui/page-shell";
import { TextLink } from "@/components/ui/text-link";
import { signOutUser } from "@/lib/supabase/auth";
import { deleteAllResults, updateUsername, type AccountActionError } from "@/lib/supabase/account";

const USERNAME_PATTERN = /^[A-Za-z0-9_.-]{3,30}$/;

const USERNAME_ERRORS: Record<AccountActionError, string> = {
    invalid: "use 3–30 letters, numbers, _ - or .",
    taken: "that username is taken",
    unavailable: "username changes aren’t available yet",
    failed: "couldn’t update your username. try again.",
};

const DELETE_ERRORS: Record<AccountActionError, string> = {
    invalid: "couldn’t delete your results. try again.",
    taken: "couldn’t delete your results. try again.",
    unavailable: "deleting results isn’t available yet",
    failed: "couldn’t delete your results. try again.",
};

function ManageRow({ title, description, children }: { title: string; description: React.ReactNode; children: React.ReactNode }) {
    return (
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
            <div className="flex flex-col gap-1">
                <span className="text-sm text-foreground">{title}</span>
                <span className="text-xs text-muted-foreground">{description}</span>
            </div>
            {children}
        </div>
    );
}

function UsernameForm({ username, onChange }: { username: string; onChange: (username: string) => void }) {
    const [value, setValue] = useState(username);
    const [status, setStatus] = useState<{ kind: "idle" | "saving" | "saved" } | { kind: "error"; message: string }>({ kind: "idle" });
    const trimmed = value.trim();

    async function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!USERNAME_PATTERN.test(trimmed)) {
            setStatus({ kind: "error", message: USERNAME_ERRORS.invalid });
            return;
        }
        setStatus({ kind: "saving" });
        const result = await updateUsername(trimmed);
        if (result.error) {
            setStatus({ kind: "error", message: USERNAME_ERRORS[result.error] });
            return;
        }
        onChange(result.username ?? trimmed);
        setValue(result.username ?? trimmed);
        setStatus({ kind: "saved" });
    }

    return (
        <form onSubmit={submit} className="flex flex-col gap-1.5" noValidate>
            <div className="flex gap-2">
                <Input
                    aria-label="username"
                    name="username"
                    autoComplete="username"
                    value={value}
                    maxLength={30}
                    onChange={(event) => { setValue(event.target.value); setStatus({ kind: "idle" }); }}
                    aria-invalid={status.kind === "error" ? true : undefined}
                    aria-describedby="username-status"
                    className="py-1.5 sm:w-56"
                />
                <Button
                    type="submit"
                    variant="secondary"
                    size="sm"
                    disabled={status.kind === "saving" || trimmed === username}
                >
                    {status.kind === "saving" ? "saving…" : "save"}
                </Button>
            </div>
            <p id="username-status" className="min-h-4 text-xs" role={status.kind === "error" ? "alert" : "status"}>
                {status.kind === "error" && <span className="text-destructive">{status.message}</span>}
                {status.kind === "saved" && <span className="text-muted-foreground">username updated</span>}
            </p>
        </form>
    );
}

function DeleteResults({ username, count, onDeleted }: { username: string; count: number; onDeleted: () => void }) {
    const [open, setOpen] = useState(false);
    const [confirmation, setConfirmation] = useState("");
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string>();
    const label = `${count.toLocaleString("en-US")} ${count === 1 ? "result" : "results"}`;

    async function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (confirmation !== username) return;
        setPending(true);
        setError(undefined);
        const result = await deleteAllResults();
        setPending(false);
        if (result.error) {
            setError(DELETE_ERRORS[result.error]);
            return;
        }
        setOpen(false);
        setConfirmation("");
        onDeleted();
    }

    return (
        <div className="flex flex-col gap-4">
            <ManageRow title="delete all results" description={`permanently removes your ${label} and your leaderboard entries`}>
                {!open && <Button variant="destructive" size="sm" onClick={() => setOpen(true)}>delete results</Button>}
            </ManageRow>
            {open && (
                <form onSubmit={submit} className="flex flex-col gap-4 rounded-lg bg-card p-4">
                    <TextField
                        label={<>type <span className="text-destructive">{username}</span> to confirm</>}
                        value={confirmation}
                        onChange={(event) => setConfirmation(event.target.value)}
                        autoComplete="off"
                        spellCheck={false}
                        autoFocus
                        error={error}
                        className="[&_input]:bg-background"
                    />
                    <div className="flex flex-wrap justify-end gap-2">
                        <Button variant="ghost" size="sm" disabled={pending} onClick={() => { setOpen(false); setConfirmation(""); setError(undefined); }}>cancel</Button>
                        <Button type="submit" variant="destructive" size="sm" disabled={pending || confirmation !== username}>
                            {pending ? "deleting…" : `delete ${label}`}
                        </Button>
                    </div>
                </form>
            )}
        </div>
    );
}

export function AccountSettings({ username, email, resultCount, onUsernameChange, onResultsDeleted }: {
    username: string | null;
    email: string | null;
    resultCount: number;
    onUsernameChange: (username: string) => void;
    onResultsDeleted: () => void;
}) {
    const router = useRouter();
    const [signingOut, setSigningOut] = useState(false);
    const [signOutError, setSignOutError] = useState(false);

    async function signOut() {
        setSigningOut(true);
        setSignOutError(false);
        const { error } = await signOutUser();
        if (error) {
            setSigningOut(false);
            setSignOutError(true);
            return;
        }
        router.push("/signin");
        router.refresh();
    }

    return (
        <Section title="account" id="account-settings">
            <div className="flex flex-col gap-6">
                {username != null && (
                    <ManageRow title="username" description="shown on the leaderboard">
                        <UsernameForm username={username} onChange={onUsernameChange} />
                    </ManageRow>
                )}
                {email && (
                    <ManageRow title="email" description="used to sign in">
                        <span className="break-all text-sm text-muted-foreground">{email}</span>
                    </ManageRow>
                )}
                <ManageRow title="password" description="we’ll email you a reset link">
                    <TextLink href="/reset-password" className="text-sm">reset password</TextLink>
                </ManageRow>
                <ManageRow title="settings" description="theme, language and test options">
                    <TextLink href="/settings" className="text-sm">open settings</TextLink>
                </ManageRow>
                <ManageRow title="sign out" description="sign out on this device">
                    <div className="flex flex-col items-start gap-1 sm:items-end">
                        <Button variant="secondary" size="sm" onClick={signOut} disabled={signingOut}>
                            {signingOut ? "signing out…" : "sign out"}
                        </Button>
                        {signOutError && <p role="alert" className="text-xs text-destructive">couldn’t sign out. try again.</p>}
                    </div>
                </ManageRow>
                {username != null && resultCount > 0 && (
                    <DeleteResults username={username} count={resultCount} onDeleted={onResultsDeleted} />
                )}
            </div>
        </Section>
    );
}
