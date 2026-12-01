"use client";

import { ChevronLeft, ChevronRight, ChevronsLeft, LocateFixed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";

function IconButton({ label, disabled, onClick, children }: {
    label: string;
    disabled?: boolean;
    onClick: () => void;
    children: React.ReactNode;
}) {
    const button = (
        <Button variant="ghost" size="icon" aria-label={label} disabled={disabled} onClick={onClick}>
            {children}
        </Button>
    );
    // disabled buttons don't fire pointer events, so skip the tooltip there
    return disabled ? button : <Tooltip content={label}>{button}</Tooltip>;
}

export function LeaderboardPagination({
    page,
    pages,
    hasNext,
    myPage,
    onPage,
    onJump,
    label,
}: {
    page: number;
    /** null when the total is unknown */
    pages: number | null;
    hasNext: boolean;
    /** page holding the signed-in user's entry, if they have one */
    myPage: number | null;
    onPage: (page: number) => void;
    onJump: () => void;
    label: string;
}) {
    return (
        <nav aria-label={label} className="flex items-center gap-1 text-sm text-muted-foreground">
            {myPage != null && (
                <IconButton label="jump to my rank" onClick={onJump}>
                    <LocateFixed strokeWidth={1.5} />
                </IconButton>
            )}
            <IconButton label="first page" disabled={page <= 1} onClick={() => onPage(1)}>
                <ChevronsLeft strokeWidth={1.5} />
            </IconButton>
            <IconButton label="previous page" disabled={page <= 1} onClick={() => onPage(page - 1)}>
                <ChevronLeft strokeWidth={1.5} />
            </IconButton>
            <span className="min-w-16 text-center tabular-nums" aria-live="polite">
                {pages == null ? page : `${page} / ${pages}`}
            </span>
            <IconButton label="next page" disabled={!hasNext} onClick={() => onPage(page + 1)}>
                <ChevronRight strokeWidth={1.5} />
            </IconButton>
        </nav>
    );
}
