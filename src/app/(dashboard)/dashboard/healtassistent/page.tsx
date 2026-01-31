"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { useSidebarLayout } from "@/components/ui/LayoutClient";
import { useChatSubmit } from "@/hooks/useChatSubmit";
import { useGetAIChatMessagesByChatID } from "@/hooks/useAIMessage";
import { useSocket } from "@/common/lib/socketIo";
import { ChatInput } from "@/components/healtassistent/BtnChat";
import { ChatMessage } from "@/components/healtassistent/Message";
import { LoadingAnimation } from "@/components/healtassistent/LoadingAnimation";
import { AIMessageModel } from "@/common/model/aimessage";

export default function ChatAIPage() {
  const socket = useSocket();
  const searchParams = useSearchParams();
  const chatId = searchParams.get("chatId");

  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<AIMessageModel[]>([]);
  const [isWaitingForResponse, setIsWaitingForResponse] = useState(false);

  const { sidebarCollapsed } = useSidebarLayout();
  const containerWidth = useMemo(
    () => (sidebarCollapsed ? "max-w-screen-2xl" : "max-w-7xl"),
    [sidebarCollapsed]
  );

  /* =======================
     FETCH INITIAL MESSAGES
  ======================== */
  const { data: messagesData } = useGetAIChatMessagesByChatID(chatId || "");

  useEffect(() => {
    if (Array.isArray(messagesData)) {
      setMessages(messagesData);
    }
  }, [messagesData]);

  /* =======================
     SCROLL TO BOTTOM
  ======================== */
  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      const el = document.querySelector("[data-chat-container]");
      if (el) el.scrollTop = el.scrollHeight;
    }, 20);
  }, []);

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

      setMessages(prev => [...prev, optimistic]);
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
    socket,
    onOptimisticUpdate: addOptimisticMessage,
  });

  const handleSubmit = useCallback(() => {
    if (!input.trim()) return;

    // 🔑 LOADING NYALA HANYA DI SINI
    setIsWaitingForResponse(true);
    submitToServer();
  }, [submitToServer, input]);

  /* =======================
     SOCKET ROOM
  ======================== */
  useEffect(() => {
    if (!socket || !chatId) return;

    socket.emit("join:room", chatId);
    return () => {
      socket.emit("leave:room", chatId);
    };
  }, [socket, chatId]);

  /* =======================
     SOCKET MESSAGE HANDLER
  ======================== */
  useEffect(() => {
    if (!socket || !chatId) return;

    const handleNewMessage = (msg: AIMessageModel) => {
      setMessages(prev => {
        // anti duplicate
        if (prev.some(m => m.id === msg.id)) return prev;

        // buang optimistic message
        const clean = prev.filter(m => !m.id.startsWith("temp-"));

        return [...clean, msg];
      });

      // 🔑 LOADING MATI HANYA JIKA AI DATANG
      if (msg.sender_role === "ASSISTANT") {
        setIsWaitingForResponse(false);
      }

      scrollToBottom();
    };

    socket.on("new:message", handleNewMessage);

    return () => {
      socket.off("new:message", handleNewMessage);
    };
  }, [socket, chatId, scrollToBottom]);

  /* =======================
     SAFETY TIMEOUT (OPTIONAL)
  ======================== */
  useEffect(() => {
    if (!isWaitingForResponse) return;

    const timeout = setTimeout(() => {
      setIsWaitingForResponse(false);
    }, 30000);

    return () => clearTimeout(timeout);
  }, [isWaitingForResponse]);

  /* =======================
     RENDER
  ======================== */
  return (
    <div className={`${containerWidth} mx-auto px-4 min-h-screen py-6 -mt-6`}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Health Assistant AI
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          Ada yang bisa aku bantu soal kesehatanmu hari ini?
        </p>
      </div>

      <div className="space-y-4">
        <div
          data-chat-container
          className="bg-white rounded-2xl p-6 shadow-sm h-133.75 overflow-y-auto flex flex-col space-y-4"
        >
          {messages.length === 0 && !isWaitingForResponse && (
            <div className="flex-1 flex items-center justify-center">
              <span className="text-gray-400 text-sm">
                Mulai chat dengan AI
              </span>
            </div>
          )}

          {messages.map(msg => (
            <ChatMessage key={msg.id} message={msg} />
          ))}

          {isWaitingForResponse && <LoadingAnimation />}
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
