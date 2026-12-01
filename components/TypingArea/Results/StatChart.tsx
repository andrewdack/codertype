"use client";

import {
    CartesianGrid,
    ComposedChart,
    Line,
    ResponsiveContainer,
    Scatter,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import { WPMpoint } from "@/hooks/useEngine";

const AXIS = { stroke: "var(--faint)", tick: { fill: "var(--muted-foreground)", fontSize: 12 }, tickLine: false } as const;
const SERIES = [
    { key: "wpm", label: "wpm", swatch: "bg-vscode-blue h-0.5" },
    { key: "raw", label: "raw", swatch: "bg-muted-foreground h-0.5" },
    { key: "errors", label: "errors", swatch: "text-destructive" },
] as const;

function ErrorMark({ cx, cy, payload }: { cx?: number; cy?: number; payload?: { newErrors: number | null } }) {
    if (!payload?.newErrors || !Number.isFinite(cx) || !Number.isFinite(cy)) return <g />;
    const r = 3.5;
    return (
        <path
            d={`M${cx! - r},${cy! - r}L${cx! + r},${cy! + r}M${cx! + r},${cy! - r}L${cx! - r},${cy! + r}`}
            stroke="var(--destructive)"
            strokeWidth={1.5}
        />
    );
}

export default function StatChart({ statHistory }: { statHistory: WPMpoint[] }) {
    if (statHistory.length < 2) {
        return (
            <p role="status" className="flex h-full min-h-32 items-center justify-center px-4 text-center text-sm text-muted-foreground">
                this run was too short to chart.
            </p>
        );
    }

    const data = statHistory.map((point, i) => {
        const newErrors = point.errors - (statHistory[i - 1]?.errors ?? 0);
        return { ...point, newErrors: newErrors > 0 ? newErrors : null };
    });

    return (
        <figure className="flex h-full w-full flex-col gap-2" aria-label="wpm over time">
            <figcaption className="flex justify-end gap-4 text-xs text-muted-foreground">
                {SERIES.map(({ key, label, swatch }) => (
                    <span key={key} className="inline-flex items-center gap-1.5">
                        {key === "errors" ? (
                            <span aria-hidden className={`${swatch} leading-none`}>×</span>
                        ) : (
                            <span aria-hidden className={`${swatch} inline-block w-3 rounded-full`} />
                        )}
                        {label}
                    </span>
                ))}
            </figcaption>
            <div className="h-44 w-full min-w-0 sm:h-52">
                <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 176 }}>
                    <ComposedChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
                        <CartesianGrid vertical={false} stroke="var(--border)" />
                        <XAxis dataKey="timeSec" {...AXIS} minTickGap={16} tickFormatter={(value) => `${value}s`} />
                        <YAxis yAxisId="wpm" {...AXIS} width={36} allowDecimals={false} domain={[0, "auto"]} />
                        <YAxis
                            yAxisId="errors"
                            orientation="right"
                            {...AXIS}
                            width={24}
                            allowDecimals={false}
                            domain={[0, (max: number) => Math.max(2, max + 1)]}
                        />
                        <Tooltip
                            cursor={{ stroke: "var(--faint)" }}
                            contentStyle={{
                                background: "var(--card)",
                                border: "1px solid var(--border)",
                                borderRadius: "10px",
                                fontSize: 12,
                            }}
                            labelStyle={{ color: "var(--muted-foreground)" }}
                            labelFormatter={(label) => `${label}s`}
                            formatter={(value, name) => [typeof value === "number" ? Math.round(value) : value, name]}
                        />
                        <Line
                            type="monotone"
                            dataKey="rawWpm"
                            yAxisId="wpm"
                            name="raw"
                            dot={false}
                            strokeWidth={1.5}
                            stroke="var(--muted-foreground)"
                            isAnimationActive={false}
                        />
                        <Line
                            type="monotone"
                            dataKey="adjWpm"
                            yAxisId="wpm"
                            name="wpm"
                            dot={false}
                            strokeWidth={2.5}
                            stroke="var(--vscode-blue)"
                            isAnimationActive={false}
                        />
                        <Scatter
                            dataKey="newErrors"
                            yAxisId="errors"
                            name="errors"
                            shape={ErrorMark}
                            isAnimationActive={false}
                        />
                    </ComposedChart>
                </ResponsiveContainer>
            </div>
        </figure>
    );
}
