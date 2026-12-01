import { PageHeader } from "@/components/ui/page-shell";
import { Tooltip } from "@/components/ui/tooltip";
import { daysAgo, localDate } from "./options";

export function ProfileHeader({ username, joined }: { username: string; joined: string | null }) {
    return (
        <PageHeader
            title={
                <span className="flex min-w-0 items-center gap-4">
                    <span
                        aria-hidden
                        className="flex size-14 shrink-0 items-center justify-center rounded-full bg-card text-2xl font-bold text-vscode-blue"
                    >
                        {username.charAt(0).toLowerCase() || "?"}
                    </span>
                    <span className="min-w-0 break-all">{username}</span>
                </span>
            }
            subtitle={joined && (
                <Tooltip content={daysAgo(joined)}>
                    <span tabIndex={0} className="rounded">joined {localDate(joined, { day: "numeric", month: "short", year: "numeric" })}</span>
                </Tooltip>
            )}
        />
    );
}
