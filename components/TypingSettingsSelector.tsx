"use client";

// test mode/time/length pills; reads and writes the settings store directly
import { motion, AnimatePresence } from "framer-motion";
import { useSettings } from "@/lib/settings";
import {
    LENGTH_OPTIONS,
    TIME_OPTIONS,
    type LengthOption,
    type ModeOption,
    type TimeOption,
} from "@/lib/settings/schema";
import { PillGroup, PillOption } from "@/components/ui/segmented-control";

export type TypingSettings = {
    type: ModeOption;
    time: TimeOption;
    length: LengthOption;
};

export default function TypingSettingsSelector({ visible = true }: { visible?: boolean }) {
    const { settings, set } = useSettings();
    return (
        <motion.div
            className="flex flex-wrap justify-center gap-3"
            animate={{ opacity: visible ? 1 : 0 }}
            transition={{ duration: 0.15 }}
            style={{ pointerEvents: visible ? "auto" : "none" }}
            inert={visible ? undefined : true}
        >
            <PillGroup label="test mode">
                <PillOption active={settings.mode === "time"} onClick={() => set("mode", "time")}>time</PillOption>
                <PillOption active={settings.mode === "length"} onClick={() => set("mode", "length")}>length</PillOption>
            </PillGroup>

            <AnimatePresence mode="wait">
                <motion.div
                    key={settings.mode}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.1 }}
                >
                    {settings.mode === "time" ? (
                        <PillGroup label="test duration">
                            {TIME_OPTIONS.map((time) => (
                                <PillOption
                                    key={time}
                                    active={settings.time === time}
                                    aria-label={time === "inf" ? "infinite" : `${time} seconds`}
                                    onClick={() => set("time", time)}
                                >
                                    {time}
                                </PillOption>
                            ))}
                        </PillGroup>
                    ) : (
                        <PillGroup label="snippet length">
                            {LENGTH_OPTIONS.map((length) => (
                                <PillOption key={length} active={settings.length === length} onClick={() => set("length", length)}>
                                    {length}
                                </PillOption>
                            ))}
                        </PillGroup>
                    )}
                </motion.div>
            </AnimatePresence>
        </motion.div>
    );
}
