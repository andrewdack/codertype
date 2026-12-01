import type { Metadata } from "next";

export const metadata: Metadata = { title: "sign in" };

export default function SigninLayout({ children }: { children: React.ReactNode }) {
    return children;
}
