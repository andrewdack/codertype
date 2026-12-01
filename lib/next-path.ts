/** Same-origin path to return to after sign-in, or the fallback for anything else. */
export function safeNextPath(value: string | null | undefined, fallback = "/account"): string {
    // URL parsing drops tabs/newlines and treats "\\" as "/", so either could turn "/x" into "//host".
    if (!value || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(value)) return fallback;
    return value;
}
