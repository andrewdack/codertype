"use client";

import {
    Line,
    XAxis,
    YAxis,
    ResponsiveContainer,
    Tooltip,
    Legend,
    CartesianGrid,
    ComposedChart,
} from "recharts";
import { WPMpoint } from "@/hooks/useEngine";

export default function StatChart({
    statHistory,
}: {
    statHistory: WPMpoint[];
}) {
    if (!statHistory.length) {
        return (
            <p className="flex h-full items-center justify-center px-4 text-center text-sm text-muted-foreground">
                This run was too short to chart.
            </p>
        );
    }

    return (
        <ResponsiveContainer width="100%" height={240} className="pl-4 pt-5">
            <ComposedChart
                data={statHistory}
                margin={{
                    top: 20,
                    right: 10,
                    bottom: 5,
                    left: 0,
                }}
            >
                <CartesianGrid opacity={0.2} stroke="var(--muted-foreground)" />
                <XAxis
                    dataKey="timeSec"
                    height={50}
                    label={{ value: "seconds", position: "insideBottom", offset: 0 }}
                />
                <YAxis
                    yAxisId="left"
                    width={60}
                    label={{
                        value: "words per minute",
                        angle: -90,
                        dx: -20,
                        position: "center",
                    }}
                />
                <YAxis
                    yAxisId="right"
                    orientation="right"
                    dataKey="errors"
                    label={{
                        value: "errors",
                        angle: 90,
                        dx: 20,
                        position: "center",
                    }}
                />
                <Tooltip
                    cursor={{ stroke: "var(--muted-foreground)" }}
                    contentStyle={{
                        background: "var(--card)",
                        borderColor: "var(--background)",
                        borderRadius: "8px",
                    }}
                    labelFormatter={() => ""}
                    formatter={(value) =>
                        typeof value === "number" ? value.toFixed(0) : value
                    }
                />

                <Line
                    type="monotone"
                    dataKey="rawWpm"
                    yAxisId="left"
                    dot={false}
                    strokeWidth={2}
                    stroke="var(--muted-foreground)"
                    strokeDasharray="4 2"
                    name="raw"
                />
                <Line
                    type="monotone"
                    dataKey="burstWpm"
                    yAxisId="left"
                    dot={false}
                    strokeWidth={2}
                    stroke="#93c5fd"
                    name="burst"
                />
                <Line
                    type="monotone"
                    dataKey="errors"
                    stroke="#fca5a5"
                    name="errors"
                    dot={false}
                    strokeWidth={1}
                    strokeDasharray="4 2"
                    yAxisId='right'
                />
                <Line
                    type="monotone"
                    dataKey="adjWpm"
                    yAxisId="left"
                    dot={false}
                    strokeWidth={4}
                    stroke="var(--vscode-blue)"
                    name="wpm"
                />
                <Legend align="right" />
            </ComposedChart>
        </ResponsiveContainer>
    );
}
