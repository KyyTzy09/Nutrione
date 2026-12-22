import { AIMessageModel } from "@/common/model/aimessage";
import {
  User,
  Sparkles,
  Copy,
  Check,
  Trash2,
  RotateCw,
  AlertCircle,
} from "lucide-react";
import { useState } from "react";
import { motion } from "motion/react";

interface ChatMessageProps {
  message: AIMessageModel;
  isFailed?: boolean;
  canRetry?: boolean;
  onRetry?: () => void;
  onDelete?: () => void;
}

export function ChatMessage({
  message,
  isFailed = false,
  canRetry = false,
  onRetry,
  onDelete,
}: ChatMessageProps) {
  const isUser = message.sender_role === "USER";
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatTime = (date: Date | string) => {
    if (!date) return "";
    const dateObj = typeof date === "string" ? new Date(date) : date;
    if (Number.isNaN(dateObj.getTime())) return "";
    const now = new Date();
    const diffMs = now.getTime() - dateObj.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return "baru saja";
    if (diffMins < 60) return `${diffMins} mnt lalu`;

    return dateObj.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className={`flex items-end gap-2.5 ${isUser ? "flex-row-reverse" : ""}`}
    >
      {/* Avatar */}
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border ${
          isUser
            ? "bg-[#141413] border-[#141413] text-white"
            : isFailed
            ? "bg-[#FEF2F2] border-[#B91C1C]/30 text-[#B91C1C]"
            : "bg-[#FFE766] border-[#F0D75A] text-[#141413]"
        }`}
      >
        {isUser ? (
          <User className="h-4 w-4" strokeWidth={2.2} />
        ) : isFailed ? (
          <AlertCircle className="h-4 w-4" strokeWidth={2.3} />
        ) : (
          <Sparkles className="h-4 w-4" strokeWidth={2.3} />
        )}
      </div>

      {/* Bubble */}
      <div
        className={`group max-w-[82%] sm:max-w-[72%] rounded-2xl px-4 py-3.5 ${
          isUser
            ? "bg-[#FFE766] border border-[#F0D75A] text-[#141413] rounded-br-sm shadow-[0_2px_10px_rgba(20,20,19,0.08)]"
            : isFailed
            ? "bg-[#FEF2F2] border border-[#B91C1C]/25 text-[#141413] rounded-bl-sm shadow-xs"
            : "bg-white dark:!bg-[#2B2B34] border border-border dark:border-[#434352] text-[#141413] rounded-bl-sm shadow-[0_3px_14px_rgba(20,20,19,0.08)]"
        }`}
      >
        <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">
          {message.content}
        </p>

        <div className="mt-2 flex items-center justify-between gap-3">
          <span
            className={`text-[11px] font-medium tabular-nums ${
              isUser ? "text-[#141413]/70" : "text-muted-foreground"
            }`}
          >
            {isUser ? "Kamu" : "Gree AI"} · {formatTime(message.CreatedAt)}
          </span>

          <div className="flex items-center gap-1">
            {/* Retry button on latest failed AI response */}
            {!isUser && canRetry && onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#141413] hover:bg-[#2A2A28] px-2.5 py-1 text-[11px] font-extrabold text-[#FFE766] transition-colors cursor-pointer"
                title="Kirim ulang pertanyaan"
              >
                <RotateCw className="h-3 w-3" />
                Coba Lagi
              </button>
            )}

            {/* Copy button on AI response */}
            {!isUser && !isFailed && (
              <button
                type="button"
                onClick={handleCopy}
                className="opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex h-6 w-6 items-center justify-center rounded-lg hover:bg-[#F6F6F3] text-muted-foreground hover:text-[#141413] cursor-pointer"
                title="Salin pesan"
                aria-label="Salin pesan"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-[#15803D]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            )}

            {/* Delete 1-turn button on USER message */}
            {isUser && onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex h-6 w-6 items-center justify-center rounded-lg hover:bg-[#141413]/12 text-[#141413]/70 hover:text-[#B91C1C] cursor-pointer"
                title="Hapus pesan & balasannya"
                aria-label="Hapus pesan"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
