"use client";

import * as React from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";

export const TooltipProvider = TooltipPrimitive.Provider;
export const Tooltip = TooltipPrimitive.Root;
export const TooltipTrigger = TooltipPrimitive.Trigger;

export function TooltipContent({
  children,
  sideOffset = 4,
}: {
  children: React.ReactNode;
  sideOffset?: number;
}) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        sideOffset={sideOffset}
        className="z-50 max-w-xs rounded border border-navy bg-navy px-2.5 py-1.5 text-xs text-white"
      >
        {children}
        <TooltipPrimitive.Arrow className="fill-navy" />
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  );
}
