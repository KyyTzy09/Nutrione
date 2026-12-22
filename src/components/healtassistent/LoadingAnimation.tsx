"use client";

import { Sparkles } from "lucide-react";

export function LoadingAnimation() {
  return (
    <div className="flex items-end gap-2.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#FFE766] border border-[#F0D75A] text-[#141413]">
        <Sparkles className="h-4 w-4" strokeWidth={2.3} />
      </div>
      <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm bg-white border border-border px-4 py-3.5 shadow-[0_2px_10px_rgba(20,20,19,0.04)]">
        <span
          className="h-2 w-2 rounded-full bg-[#141413] animate-bounce"
          style={{ animationDelay: "0s" }}
        />
        <span
          className="h-2 w-2 rounded-full bg-[#141413]/70 animate-bounce"
          style={{ animationDelay: "0.14s" }}
        />
        <span
          className="h-2 w-2 rounded-full bg-[#141413]/45 animate-bounce"
          style={{ animationDelay: "0.28s" }}
        />
      </div>
    </div>
  );
}
