"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

function CallbackError({ message }: { message: string }) {
    const params = useSearchParams();
    if (params.get("error") !== "auth_error") return null;
    return <p role="alert" className="text-sm text-destructive">{message}</p>;
}

export default function AuthCallbackError({ message }: { message: string }) {
    return (
        <Suspense>
            <CallbackError message={message} />
        </Suspense>
    );
}
