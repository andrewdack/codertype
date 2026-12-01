"use client";

import { Slider as SliderPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

/** Single-value slider. Accent range, light thumb. Always pass aria-label. */
export function Slider({ className, ...props }: React.ComponentProps<typeof SliderPrimitive.Root>) {
    const thumbs = (props.value ?? props.defaultValue ?? [0]).length;
    return (
        <SliderPrimitive.Root
            className={cn("relative flex h-5 w-full touch-none items-center select-none data-[disabled]:opacity-50", className)}
            {...props}
        >
            <SliderPrimitive.Track className="relative h-1 grow overflow-hidden rounded-full bg-muted">
                <SliderPrimitive.Range className="absolute h-full bg-vscode-blue" />
            </SliderPrimitive.Track>
            {Array.from({ length: thumbs }, (_, index) => (
                <SliderPrimitive.Thumb
                    key={index}
                    aria-label={props["aria-label"]}
                    className="block size-4 rounded-full bg-foreground shadow transition-transform hover:scale-110"
                />
            ))}
        </SliderPrimitive.Root>
    );
}
