import { motion } from "framer-motion";

export default function Caret({ blinking = true, visible = true }: { blinking?: boolean; visible?: boolean }) {
    if (!visible) return null;
    return (
        <motion.span
            aria-hidden={true}
            layoutId="caret"
            initial={{ opacity: 1 }}
            animate={{ opacity: blinking ? 0 : 1 }}
            exit={{ opacity: 1 }}
            transition={{
                opacity: blinking
                    ? { repeat: Infinity, duration: 0.8, ease: "easeInOut" }
                    : { duration: 0 },
                layout: { duration: 0.1, ease: "easeOut" },
            }}
            className="inline-block bg-vscode-blue w-0.5 h-3 sm:h-4 md:h-5 lg:h-6 xl:h-7 absolute mt-0.5 sm:mt-1"
        />
    );
}
