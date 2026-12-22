"use client";

import { KeyboardEvent } from "react";
import { ArrowUp, Loader2, Sparkles } from "lucide-react";

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  loading?: boolean;
}

export function ChatInput({
  value,
  onChange,
  onSubmit,
  disabled = false,
  loading = false,
}: ChatInputProps) {
  const handleSend = () => {
    if (value.trim() && !disabled && !loading) {
      onSubmit();
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !loading) {
      e.preventDefault();
      handleSend();
    }
  };

  const isButtonDisabled = disabled || loading || !value.trim();

  return (
    <div className="rounded-3xl bg-white border border-border p-3.5 sm:p-4 shadow-[0_6px_24px_rgba(20,20,19,0.05)] focus-within:border-[#141413]/40 transition-colors">
      <div className="flex items-start gap-2.5">
        <Sparkles
          className="mt-1 h-4 w-4 shrink-0 text-[#141413]"
          strokeWidth={2.2}
        />
        <textarea
          rows={2}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={loading}
          placeholder="Tanyakan apa saja seputar nutrisi, kalori, atau pola hidup sehat..."
          className="w-full resize-none bg-transparent text-sm text-[#141413] placeholder:text-muted-foreground outline-none leading-relaxed disabled:opacity-60"
        />
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-3 pt-2 border-t border-border/60">
        <span className="text-xs font-medium text-muted-foreground">
          Enter untuk kirim · Shift + Enter untuk baris baru
        </span>

        <button
          type="button"
          onClick={handleSend}
          disabled={isButtonDisabled}
          aria-label="Kirim pesan"
          className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors cursor-pointer ${
            !isButtonDisabled
              ? "bg-[#141413] text-[#FFE766] hover:bg-[#2A2A28]"
              : "bg-[#ECECE8] text-muted-foreground cursor-not-allowed"
          }`}
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ArrowUp className="h-4 w-4" strokeWidth={2.5} />
          )}
        </button>
      </div>
    </div>
  );
}
