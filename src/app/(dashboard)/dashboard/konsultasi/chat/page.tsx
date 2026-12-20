"use client"

import React, { useCallback, useEffect, useRef, useState } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, Send, CheckCheck } from "lucide-react"
import { useCreateDoctorMessage, useGetMessagesByRoomID } from "@/hooks/useDoctorChatMessage"
import { useDoctorChatById } from "@/hooks/useDoctorChat"
import { useRealtime, useRealtimeEvent } from "@/providers/RealtimeProvider"

export default function KonsultanPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const queryClient = useQueryClient()
  const { joinConsultRoom, leaveConsultRoom } = useRealtime()
  const chatId = searchParams.get("chatId") as string;

  const { data, isLoading } = useDoctorChatById(chatId)
  const { data: messages } = useGetMessagesByRoomID(chatId || "");

  const { mutate: createMessage, isPending } = useCreateDoctorMessage()

  const [message, setMessage] = useState("")
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!chatId) return
    joinConsultRoom(chatId)
    return () => {
      leaveConsultRoom(chatId)
    }
  }, [chatId, joinConsultRoom, leaveConsultRoom])

  const handleIncomingMessage = useCallback(() => {
    if (!chatId) return
    queryClient.invalidateQueries({ queryKey: ["doctor-messages", chatId] })
    queryClient.invalidateQueries({ queryKey: ["user-doctor-chatrooms"] })
  }, [chatId, queryClient])

  useRealtimeEvent("consult:message", handleIncomingMessage)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const handleSend = async () => {
    if (!message.trim() || !chatId) return

    await createMessage({
      room_id: chatId,
      message: message.trim(),
    })

    setMessage("")
  }

  if (!chatId) {
    return (
      <div className="h-screen flex items-center justify-center text-gray-500">
        chatId tidak ada di URL
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        Memuat chat...
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* HEADER */}
      <div className="p-4 bg-white border-b flex items-center gap-3">
        <button onClick={() => router.back()}>
          <ArrowLeft />
        </button>
        <div className="font-semibold">
          {data?.data?.doctor?.full_name ?? "Dokter"}
        </div>
      </div>

      {/* MESSAGES */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages?.map((msg) => {
          const isUser = msg.sender_id === data?.data?.user_id
          return (
            <div
              key={msg.ID}
              className={`flex ${isUser ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[70%] rounded-2xl p-4 text-sm shadow
                  ${isUser
                    ? "bg-yellow-400 text-black rounded-br-md"
                    : "bg-white border rounded-bl-md"
                  }`}
              >
                <p>{msg.message}</p>
                <div className="flex justify-end items-center gap-1 mt-1 text-xs text-gray-600">
                  {new Date(msg.CreatedAt).toLocaleTimeString("id-ID", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  {isUser && <CheckCheck className="w-3 h-3" />}
                </div>
              </div>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      {/* INPUT */}
      <div className="p-4 bg-white border-t">
        <div className="flex gap-2">
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder="Ketik pesan..."
            className="flex-1 border rounded-xl px-4 py-3"
          />
          <button
            onClick={handleSend}
            disabled={isPending}
            className="bg-yellow-400 px-4 rounded-xl"
          >
            <Send />
          </button>
        </div>
      </div>
    </div>
  )
}
