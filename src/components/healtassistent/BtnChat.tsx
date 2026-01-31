"use client";

import { KeyboardEvent } from "react";
import { Send, Loader2 } from "lucide-react";

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  loading?: boolean;
}

export function ChatInput({ value, onChange, onSubmit, disabled = false, loading = false }: ChatInputProps) {
  const handleSend = () => {
    if (value.trim() && !disabled && !loading) {
      onSubmit();
    }
  };

  const handleKeyPress = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !loading) {
      e.preventDefault();
      handleSend();
    }
  };

  const isButtonDisabled = disabled || loading || !value.trim();

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-2">
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyPress={handleKeyPress}
          disabled={loading}
          placeholder="Tanyakan sesuatu tentang kesehatanmu..."
          className="flex-1 px-4 py-3 bg-transparent text-sm text-gray-900 placeholder-gray-500 focus:outline-none disabled:opacity-60 transition-opacity"
        />
        <button
          onClick={handleSend}
          disabled={isButtonDisabled}
          className={`
            w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-200
            ${!isButtonDisabled && value.trim()
              ? "bg-yellow-400 hover:bg-yellow-500 text-gray-900" 
              : "bg-gray-100 text-gray-400 cursor-not-allowed"
            }
          `}
        >
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Send className="w-5 h-5" />
          )}
        </button>
      </div>
    </div>
  );
}