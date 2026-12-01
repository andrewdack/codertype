"use client";
import { FlagTriangleRight } from "lucide-react";
import { motion } from "framer-motion";

export default function FinishButton({
    onFinish,
    className,
}: {
    onFinish: () => void;
    className?: string;
}) {
    return (
        <motion.button
            type="button"
            aria-label="Finish test"
            className={`block rounded px-8 py-2 text-muted-foreground hover:text-foreground transition-colors ${className ?? ""}`}
            onClick={onFinish}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
        >
            <FlagTriangleRight className="h-5 w-5" strokeWidth={1.5} />
        </motion.button>
    );
}
