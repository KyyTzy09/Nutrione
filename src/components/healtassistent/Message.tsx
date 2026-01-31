import { AIMessageModel } from "@/common/model/aimessage";
import { User, Copy, Check } from "lucide-react";
import { useState } from "react";

interface ChatMessageProps {
  message: AIMessageModel;
}

export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.sender_role === "USER";
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatTime = (date: Date | string) => {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const now = new Date();
    const diffMs = now.getTime() - dateObj.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return "sekarang";
    if (diffMins < 60) return `${diffMins}m lalu`;
    
    return dateObj.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className={`flex items-end gap-3 animate-fadeIn ${isUser ? "flex-row-reverse" : ""}`}>
      {/* Avatar */}
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-sm ${
          isUser ? "bg-gray-200" : "bg-yellow-400"
        }`}
      >
        {isUser ? (
          <User className="w-4 h-4 text-gray-600" />
        ) : (
          <span className="text-sm font-bold text-gray-900">AI</span>
        )}
      </div>

      {/* Message Content */}
      <div
        className={`max-w-[80%] rounded-2xl p-4 transition-all duration-200 group hover:shadow-md ${
          isUser
            ? "bg-yellow-400 text-gray-900 rounded-br-none"
            : "bg-gray-100 text-gray-900 rounded-bl-none shadow-sm"
        }`}
      >
        <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">{message.content}</p>
        <div className="flex items-center justify-between gap-2 mt-2">
          <span className="text-[10px] text-gray-600 opacity-70">
            {formatTime(message.CreatedAt)}
          </span>
          {!isUser && (
            <button
              onClick={handleCopy}
              className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 p-1 hover:bg-gray-200 rounded"
              title="Salin pesan"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-green-600" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-gray-500" />
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}