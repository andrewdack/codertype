/** Same-origin path to return to after sign-in, or the fallback for anything else. */
export function safeNextPath(value: string | null | undefined, fallback = "/account"): string {
    if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
    return value;
}
