"use client";

import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { Sparkles } from "lucide-react";
import toast from "react-hot-toast";

import { useChatSubmit } from "@/hooks/useChatSubmit";
import { useGetAIChatMessagesByChatID } from "@/hooks/useAIMessage";
import { useUserMealsToday } from "@/hooks/useUserMeal";
import { aiInsightService } from "@/services/AiInsightService";
import { aiMessageService } from "@/services/AiMessageService";
import { useRealtime, useRealtimeEvent } from "@/providers/RealtimeProvider";
import { ChatInput } from "@/components/healtassistent/BtnChat";
import { ChatMessage } from "@/components/healtassistent/Message";
import { LoadingAnimation } from "@/components/healtassistent/LoadingAnimation";
import { AssistantIllustration } from "@/components/dashboard/QuickActionIllustrations";
import { AIMessageModel } from "@/common/model/aimessage";
import { groupMessagesByDate } from "@/lib/chat-date";

const QUICK_PROMPTS = [
  "Rekomendasi makan seimbang hari ini",
  "Berapa kebutuhan protein harian saya?",
  "Tips menjaga pola makan saat sibuk",
];

function isFailedAIMessage(msg: AIMessageModel): boolean {
  if (msg.sender_role !== "ASSISTANT") return false;
  const text = (msg.content || "").toLowerCase();
  return (
    text.includes("mengalami kendala saat memproses") ||
    text.includes("silakan kirim pesan lagi")
  );
}

export default function ChatAIPage() {
  const { joinRoom, leaveRoom } = useRealtime();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const chatId = searchParams.get("chatId");

  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<AIMessageModel[]>([]);
  const [isWaitingForResponse, setIsWaitingForResponse] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  const bottomRef = useRef<HTMLDivElement>(null);

  /* =======================
     CONTEXT DATA (Header Card)
  ======================== */
  const { data: messagesData } = useGetAIChatMessagesByChatID(chatId || "");
  const { data: todayMeals = [] } = useUserMealsToday();
  const { data: insightResp } = useQuery({
    queryKey: ["ai-insight-latest"],
    queryFn: () => aiInsightService.getAiInsight(),
    retry: false,
  });

  const todayCalories = useMemo(
    () => todayMeals.reduce((sum, m) => sum + Number(m.Calories ?? 0), 0),
    [todayMeals]
  );

  const healthScore = insightResp?.data?.health_score;

  /* =======================
     SCROLL TO BOTTOM (only inside chat container)
  ======================== */
  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    requestAnimationFrame(() => {
      const el = chatContainerRef.current;
      if (el) {
        el.scrollTo({ top: el.scrollHeight, behavior });
      }
    });
  }, []);

  useEffect(() => {
    if (Array.isArray(messagesData)) {
      setMessages(messagesData);
    }
  }, [messagesData]);

  // Auto-scroll to latest message on initial load, new messages, or typing indicator
  useEffect(() => {
    scrollToBottom(messages.length > 0 ? "auto" : "smooth");
  }, [messages.length, isWaitingForResponse, scrollToBottom]);

  /* =======================
     OPTIMISTIC USER MESSAGE
  ======================== */
  const addOptimisticMessage = useCallback(
    (content: string) => {
      const optimistic = {
        id: `temp-${Date.now()}`,
        content,
        sender_role: "USER",
        CreatedAt: new Date(),
        image_url: null,
        confidence: null,
        user_id: "",
        chat_id: chatId ?? "",
      } as unknown as AIMessageModel;

      setMessages((prev) => [...prev, optimistic]);
      scrollToBottom();
    },
    [scrollToBottom, chatId]
  );

  /* =======================
     SUBMIT CHAT
  ======================== */
  const { handleSubmit: submitToServer, isDisabled } = useChatSubmit({
    chatId: chatId ?? "",
    input,
    setInput,
    onOptimisticUpdate: addOptimisticMessage,
  });

  const handleSubmit = useCallback(() => {
    if (!input.trim()) return;
    setIsWaitingForResponse(true);
    submitToServer();
  }, [submitToServer, input]);

  /* =======================
     WEBSOCKET ROOM
  ======================== */
  useEffect(() => {
    if (!chatId) return;
    joinRoom(chatId);
    return () => {
      leaveRoom(chatId);
    };
  }, [chatId, joinRoom, leaveRoom]);

  /* =======================
     WEBSOCKET MESSAGE HANDLER
  ======================== */
  const handleNewMessage = useCallback(
    (raw: Partial<AIMessageModel> & Record<string, unknown>) => {
      if (!raw || typeof raw !== "object") return;

      const msgChatId = (raw.chat_id ?? raw.ChatID) as string | undefined;
      if (chatId && msgChatId && msgChatId !== chatId) return;

      const msgId = (raw.id ?? raw.ID) as string | undefined;
      const senderRole = (raw.sender_role ?? raw.SenderRole) as
        | "USER"
        | "ASSISTANT"
        | undefined;
      const content = (raw.content ?? raw.Content ?? "") as string;
      const imageUrl = (raw.image_url ?? raw.ImageURL ?? "") as string;
      const confidence = String(raw.confidence ?? raw.Confidence ?? "");
      const userId = (raw.user_id ?? raw.UserID ?? "") as string;
      const createdAt = (raw.CreatedAt ??
        raw.created_at ??
        new Date().toISOString()) as Date;
      const updatedAt = (raw.UpdatedAt ??
        raw.updated_at ??
        new Date().toISOString()) as Date;

      const normalized = {
        id: msgId ?? `ws-${Date.now()}`,
        chat_id: msgChatId ?? chatId ?? "",
        content,
        sender_role: senderRole ?? "ASSISTANT",
        image_url: imageUrl,
        confidence,
        user_id: userId,
        CreatedAt: createdAt,
        UpdatedAt: updatedAt,
      } as AIMessageModel;

      setMessages((prev) => {
        if (prev.some((m) => m.id === normalized.id)) {
          return prev.map((m) => (m.id === normalized.id ? normalized : m));
        }
        if (normalized.sender_role === "USER") {
          const clean = prev.filter((m) => !m.id.startsWith("temp-"));
          return [...clean, normalized];
        }
        return [...prev, normalized];
      });

      if (normalized.sender_role === "ASSISTANT") {
        setIsWaitingForResponse(false);
        queryClient.invalidateQueries({ queryKey: ["ai-messages", chatId] });
      }

      scrollToBottom();
    },
    [chatId, queryClient, scrollToBottom]
  );

  useRealtimeEvent<Partial<AIMessageModel> & Record<string, unknown>>(
    "aichat:updated",
    handleNewMessage
  );

  useEffect(() => {
    if (!isWaitingForResponse) return;
    const timeout = setTimeout(() => {
      setIsWaitingForResponse(false);
    }, 30000);
    return () => clearTimeout(timeout);
  }, [isWaitingForResponse]);

  const groupedMessages = useMemo(
    () => groupMessagesByDate(messages, (msg) => msg.CreatedAt),
    [messages]
  );

  const latestMessageId =
    messages.length > 0 ? messages[messages.length - 1].id : null;

  /* =======================
     DELETE 1 TURN (User message + immediate AI reply)
  ======================== */
  const handleDeleteTurn = useCallback(
    async (userMsgId: string) => {
      const idx = messages.findIndex((m) => m.id === userMsgId);
      if (idx === -1) return;

      const idsToRemove = new Set<string>([userMsgId]);
      const nextMsg = messages[idx + 1];
      if (nextMsg && nextMsg.sender_role === "ASSISTANT") {
        idsToRemove.add(nextMsg.id);
      }

      const previousSnapshot = messages;
      setMessages((prev) => prev.filter((m) => !idsToRemove.has(m.id)));

      if (userMsgId.startsWith("temp-")) return;

      try {
        await aiMessageService.deleteMessageById(userMsgId);
        queryClient.invalidateQueries({ queryKey: ["ai-messages", chatId] });
        toast.success("Pesan dihapus", { id: "ai-msg-deleted" });
      } catch {
        setMessages(previousSnapshot);
        toast.error("Gagal menghapus pesan");
      }
    },
    [messages, chatId, queryClient]
  );

  /* =======================
     RETRY LATEST FAILED AI MESSAGE (in-place update by AI message ID)
  ======================== */
  const handleRetryFailed = useCallback(
    async (failedAiMsgId: string) => {
      if (!chatId || isWaitingForResponse || failedAiMsgId.startsWith("temp-"))
        return;

      setIsWaitingForResponse(true);
      try {
        await aiMessageService.retryMessageById(failedAiMsgId);
      } catch {
        setIsWaitingForResponse(false);
        toast.error("Gagal memproses ulang balasan AI");
      }
    },
    [chatId, isWaitingForResponse]
  );

  /* =======================
     RENDER — Single-layer scroll, page-scoped editorial dot background
  ======================== */
  return (
    <div className="chat-dot-canvas relative -mx-4 sm:-mx-8 -mb-10 px-4 sm:px-8 pt-2 pb-4 h-[calc(100vh-4.5rem)] overflow-hidden flex flex-col gap-4">
      {/* Subtle Architectural Corner Pattern (adapts to Light & Dark mode) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 220 220"
        fill="none"
        className="pointer-events-none fixed top-16 right-0 h-56 w-56 opacity-40 dark:opacity-25 text-[#141413] dark:text-[#FFE766] hidden sm:block"
      >
        <path
          d="M120 0L220 100M160 0L220 60M80 0L220 140"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.18"
        />
        <rect x="172" y="28" width="12" height="12" rx="3" fill="#FFE766" />
        <rect
          x="192"
          y="48"
          width="8"
          height="8"
          rx="2"
          fill="currentColor"
          fillOpacity="0.24"
        />
        <rect
          x="150"
          y="54"
          width="6"
          height="6"
          rx="1.5"
          fill="currentColor"
          fillOpacity="0.16"
        />
      </svg>

      {/* TOP CONTEXT HEADER CARD */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="relative z-10 rounded-3xl bg-white border border-border px-5 py-4 shadow-[0_4px_18px_rgba(20,20,19,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        {/* Left: Session Identity */}
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFE766] border border-[#F0D75A] text-[#141413]">
            <Sparkles className="h-5 w-5" strokeWidth={2.3} />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-extrabold text-[#141413] tracking-tight truncate">
              Gree AI
            </h1>
            <p className="text-xs text-muted-foreground truncate">
              Asisten edukasi gizi & pola makan
            </p>
          </div>
        </div>

        {/* Right: Real Compact Health Context */}
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-x-6 gap-y-1 text-xs shrink-0">
          <div className="space-y-0.5">
            <p className="text-muted-foreground">Kalori Hari Ini</p>
            <p className="font-extrabold text-[#141413] tabular-nums">
              {Math.round(todayCalories)} kkal
            </p>
          </div>
          <div className="space-y-0.5">
            <p className="text-muted-foreground">Skor AI</p>
            <p className="font-extrabold text-[#141413] tabular-nums">
              {typeof healthScore === "number" ? `${healthScore}/100` : "—"}
            </p>
          </div>
          <div className="space-y-0.5 hidden sm:block">
            <p className="text-muted-foreground">Riwayat</p>
            <p className="font-extrabold text-[#141413] tabular-nums">
              {messages.length} pesan
            </p>
          </div>
        </div>
      </motion.section>

      {/* MESSAGE STREAM — Only this section scrolls, slim scrollbar, auto-scrolls to latest */}
      <div
        ref={chatContainerRef}
        data-chat-container
        className="chat-scrollbar relative z-10 flex-1 min-h-0 overflow-y-auto flex flex-col gap-4 py-2 pr-2"
      >
        {messages.length === 0 && !isWaitingForResponse && (
          <div className="flex flex-1 flex-col items-center justify-center text-center gap-3 py-10">
            <div className="rounded-3xl bg-white border border-border p-5 shadow-xs">
              <AssistantIllustration />
            </div>
            <h2 className="text-xl font-extrabold text-[#141413] tracking-tight">
              Halo, saya Gree!
            </h2>
            <p className="max-w-md text-sm text-muted-foreground leading-relaxed">
              Tanyakan seputar gizi, porsi makan harian, atau kebiasaan hidup
              sehat. Pilih salah satu saran di bawah untuk memulai.
            </p>
          </div>
        )}

        {groupedMessages.map((group) => (
          <div key={group.dayKey} className="space-y-4">
            {group.label !== "Hari Ini" && (
              <div className="flex justify-center">
                <span className="rounded-full bg-white/95 border border-border/80 px-3.5 py-1 text-[11px] font-bold text-muted-foreground shadow-2xs">
                  {group.label}
                </span>
              </div>
            )}

            {group.items.map((msg) => {
              const failed = isFailedAIMessage(msg);
              const canRetry =
                failed && msg.id === latestMessageId && !isWaitingForResponse;
              return (
                <ChatMessage
                  key={msg.id}
                  message={msg}
                  isFailed={failed}
                  canRetry={canRetry}
                  onRetry={
                    canRetry ? () => void handleRetryFailed(msg.id) : undefined
                  }
                  onDelete={
                    msg.sender_role === "USER"
                      ? () => void handleDeleteTurn(msg.id)
                      : undefined
                  }
                />
              );
            })}
          </div>
        ))}

        {isWaitingForResponse && <LoadingAnimation />}
        <div ref={bottomRef} />
      </div>

      {/* BOTTOM QUICK PROMPT PILLS (ABOVE INPUT) + COMPOSER */}
      <div className="relative z-20 shrink-0 pt-1 space-y-2.5">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 chat-scrollbar">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => setInput(prompt)}
              className="shrink-0 rounded-2xl bg-white dark:!bg-[#2B2B34] border border-border dark:border-[#434352] px-4 py-2 text-xs font-bold text-[#141413] shadow-[0_4px_14px_rgba(20,20,19,0.08)] hover:bg-[#FFE766] hover:border-[#F0D75A] hover:-translate-y-0.5 transition-all cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>

        <ChatInput
          value={input}
          onChange={setInput}
          onSubmit={handleSubmit}
          disabled={isDisabled}
          loading={isWaitingForResponse}
        />
      </div>
    </div>
  );
}
