"use client";

import { MotionConfig } from "framer-motion";

/** Honors the OS "reduce motion" setting for every framer-motion animation. Mounted in app/layout.tsx. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
    return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
