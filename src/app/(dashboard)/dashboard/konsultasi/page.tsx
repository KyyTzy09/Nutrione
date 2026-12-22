"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import {
  Search,
  Send,
  ArrowLeft,
  CheckCheck,
  Loader2,
  MessageCircle,
  Stethoscope,
} from "lucide-react";

import {
  useGetAllDoctors,
  useGetAllUserDoctorChatRooms,
} from "@/hooks/useDoctorChat";
import {
  useCreateDoctorMessage,
  useGetMessagesByRoomID,
} from "@/hooks/useDoctorChatMessage";
import DoctorChatService from "@/services/DoctorChatService";
import { useRealtime, useRealtimeEvent } from "@/providers/RealtimeProvider";
import { DoctorChatMessageDto } from "@/common/dto/doctorChatDto";
import { groupMessagesByDate } from "@/lib/chat-date";
import toast from "react-hot-toast";

type DoctorItem = {
  doctorId: string;
  roomId?: string;
  name: string;
  avatar?: string;
  lastUpdated?: string;
  hasRoom: boolean;
};

function getInitials(name: string): string {
  const cleaned = name
    .replace(/^(dr\.?|dokter)\s+/i, "")
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "DR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function DoctorAvatar({
  name,
  avatar,
  active = false,
  online = false,
  size = "md",
}: {
  name: string;
  avatar?: string;
  active?: boolean;
  online?: boolean;
  size?: "sm" | "md";
}) {
  const dim = size === "sm" ? "h-8 w-8 text-xs" : "h-11 w-11 text-sm";

  return (
    <div className="relative shrink-0">
      {avatar ? (
        <img
          src={avatar}
          alt={name}
          className={`${dim} rounded-full object-cover border border-border`}
        />
      ) : (
        <div
          className={`${dim} flex items-center justify-center rounded-full font-extrabold tracking-tight border transition-colors ${
            active
              ? "bg-[#141413] border-[#141413] text-[#FFE766]"
              : "bg-[#FFE766] border-[#F0D75A] text-[#141413]"
          }`}
        >
          {getInitials(name)}
        </div>
      )}
      {online && (
        <span
          aria-hidden="true"
          className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-[#15803D] ring-2 ring-white"
        />
      )}
    </div>
  );
}

function formatShortTime(dateStr?: string): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();

  if (sameDay) {
    return d.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

export default function KonsultasiPage() {
  const queryClient = useQueryClient();
  const { joinConsultRoom, leaveConsultRoom, isUserOnline, sendTyping } =
    useRealtime();

  const [search, setSearch] = useState("");
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(null);
  const [activeRoomId, setActiveRoomId] = useState<string>("");
  const [openingRoom, setOpeningRoom] = useState(false);
  const [draft, setDraft] = useState("");
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const [peerTyping, setPeerTyping] = useState(false);

  const messagesScrollRef = useRef<HTMLDivElement>(null);
  const typingStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const peerTypingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingSentRef = useRef(false);

  const { data: doctorsData, isLoading: loadingDoctors } = useGetAllDoctors();
  const { data: chatRoomsData, isLoading: loadingRooms } =
    useGetAllUserDoctorChatRooms();

  const { data: messages = [], isLoading: loadingMessages } =
    useGetMessagesByRoomID(activeRoomId);
  const { mutateAsync: sendMessage, isPending: sending } =
    useCreateDoctorMessage();

  // Merge existing chat rooms + all doctors into one clean session list
  const sessions: DoctorItem[] = useMemo(() => {
    const map = new Map<string, DoctorItem>();

    if (Array.isArray(chatRoomsData)) {
      for (const rawRoom of chatRoomsData as unknown as Array<
        Record<string, unknown>
      >) {
        const doc = (rawRoom.doctor ?? rawRoom.Doctor) as
          | Record<string, unknown>
          | undefined;
        const docProfile = (doc?.profile ?? doc?.Profile) as
          | Record<string, unknown>
          | undefined;
        const docId = String(
          rawRoom.DoctorID ??
            rawRoom.doctor_id ??
            doc?.ID ??
            doc?.id ??
            rawRoom.ID ??
            ""
        );
        const roomId = String(rawRoom.ID ?? rawRoom.id ?? "");
        if (!docId) continue;

        const name = String(
          doc?.FullName ?? doc?.full_name ?? "Dokter NutriOne"
        );
        const avatar = (docProfile?.avatar ?? docProfile?.Avatar) as
          | string
          | undefined;
        const lastUpdated = (rawRoom.last_message_at ??
          rawRoom.LastMessageAt ??
          rawRoom.UpdatedAt ??
          rawRoom.updated_at ??
          rawRoom.CreatedAt ??
          rawRoom.created_at) as string | undefined;

        map.set(docId, {
          doctorId: docId,
          roomId: roomId || undefined,
          name,
          avatar: avatar || undefined,
          lastUpdated,
          hasRoom: true,
        });
      }
    }

    if (Array.isArray(doctorsData)) {
      for (const rawDoc of doctorsData as unknown as Array<
        Record<string, unknown>
      >) {
        if (!rawDoc) continue;
        const docProfile = (rawDoc.profile ?? rawDoc.Profile) as
          | Record<string, unknown>
          | undefined;
        const docId = String(
          rawDoc.ID ?? rawDoc.id ?? rawDoc.user_id ?? ""
        );
        if (!docId || map.has(docId)) continue;
        map.set(docId, {
          doctorId: docId,
          name: String(
            rawDoc.FullName ?? rawDoc.full_name ?? "Dokter NutriOne"
          ),
          avatar: (docProfile?.avatar ?? docProfile?.Avatar) as
            | string
            | undefined,
          hasRoom: false,
        });
      }
    }

    const all = Array.from(map.values()).sort((a, b) => {
      if (a.hasRoom !== b.hasRoom) return a.hasRoom ? -1 : 1;
      const tA = a.lastUpdated ? new Date(a.lastUpdated).getTime() : 0;
      const tB = b.lastUpdated ? new Date(b.lastUpdated).getTime() : 0;
      return tB - tA;
    });
    const q = search.trim().toLowerCase();
    if (!q) return all;
    return all.filter((item) => item.name.toLowerCase().includes(q));
  }, [chatRoomsData, doctorsData, search]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.doctorId === selectedDoctorId) ?? null,
    [sessions, selectedDoctorId]
  );

  // Open or create room when selecting a doctor
  const handleSelectDoctor = useCallback(
    async (item: DoctorItem, openOnMobile = true) => {
      setSelectedDoctorId(item.doctorId);
      if (openOnMobile) {
        setMobileShowChat(true);
      }

      if (item.roomId) {
        setActiveRoomId(item.roomId);
        return;
      }

      try {
        setOpeningRoom(true);
        const res = await DoctorChatService.GetOrCreateDoctorChatRoom(
          item.doctorId
        );
        const roomId = res?.data?.ID;
        if (roomId) {
          setActiveRoomId(roomId);
          queryClient.invalidateQueries({
            queryKey: ["user-doctor-chatrooms"],
          });
        }
      } catch {
        toast.error("Gagal membuka ruang konsultasi");
      } finally {
        setOpeningRoom(false);
      }
    },
    [queryClient]
  );

  // WebSocket room join & real-time incoming messages
  useEffect(() => {
    setPeerTyping(false);
    if (!activeRoomId) return;
    joinConsultRoom(activeRoomId);
    return () => {
      if (isTypingSentRef.current) {
        sendTyping(activeRoomId, false);
        isTypingSentRef.current = false;
      }
      leaveConsultRoom(activeRoomId);
    };
  }, [activeRoomId, joinConsultRoom, leaveConsultRoom, sendTyping]);

  // Real-time typing indicator from the other participant
  const handlePeerTyping = useCallback(
    (rawPayload: unknown) => {
      if (!activeRoomId || !rawPayload || typeof rawPayload !== "object") return;
      const payload = rawPayload as {
        room_id?: string;
        user_id?: string;
        typing?: boolean;
      };
      if (payload.room_id !== activeRoomId) return;

      if (peerTypingTimeoutRef.current) {
        clearTimeout(peerTypingTimeoutRef.current);
      }

      if (payload.typing) {
        setPeerTyping(true);
        peerTypingTimeoutRef.current = setTimeout(() => {
          setPeerTyping(false);
        }, 4000);
      } else {
        setPeerTyping(false);
      }
    },
    [activeRoomId]
  );

  useRealtimeEvent("consult:typing", handlePeerTyping);

  const handleDraftChange = (value: string) => {
    setDraft(value);
    if (!activeRoomId) return;

    if (value.trim().length > 0) {
      if (!isTypingSentRef.current) {
        sendTyping(activeRoomId, true);
        isTypingSentRef.current = true;
      }
      if (typingStopTimerRef.current) {
        clearTimeout(typingStopTimerRef.current);
      }
      typingStopTimerRef.current = setTimeout(() => {
        sendTyping(activeRoomId, false);
        isTypingSentRef.current = false;
      }, 2200);
    } else if (isTypingSentRef.current) {
      sendTyping(activeRoomId, false);
      isTypingSentRef.current = false;
    }
  };

  // Append incoming WebSocket message directly into cache (no full chat refetch!)
  const handleIncomingConsultMessage = useCallback(
    (rawPayload: unknown) => {
      if (!activeRoomId || !rawPayload || typeof rawPayload !== "object") return;
      const incoming = rawPayload as Record<string, unknown>;
      const msgRoomId = String(
        incoming.DoctorChatID ?? incoming.doctor_chat_id ?? incoming.room_id ?? ""
      );
      if (msgRoomId && msgRoomId !== activeRoomId) return;

      const incomingId = String(incoming.ID ?? incoming.id ?? "");
      queryClient.setQueryData<DoctorChatMessageDto[]>(
        ["doctor-messages", activeRoomId],
        (prev = []) => {
          if (
            incomingId &&
            prev.some((m) => {
              const raw = m as unknown as Record<string, unknown>;
              return String(raw.ID ?? raw.id ?? "") === incomingId;
            })
          ) {
            return prev;
          }
          return [...prev, rawPayload as DoctorChatMessageDto];
        }
      );
    },
    [activeRoomId, queryClient]
  );

  useRealtimeEvent("consult:message", handleIncomingConsultMessage);

  // Group doctor messages by calendar day (WhatsApp style: Hari Ini, Kemarin, tanggal)
  const groupedMessages = useMemo(
    () =>
      groupMessagesByDate(messages, (msg) => {
        const raw = msg as unknown as Record<string, unknown>;
        return (raw.CreatedAt ?? raw.created_at) as string | undefined;
      }),
    [messages]
  );

  // Auto-scroll to latest message or typing bubble inside chat pane
  useEffect(() => {
    requestAnimationFrame(() => {
      const el = messagesScrollRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    });
  }, [messages.length, activeRoomId, peerTyping]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!draft.trim() || !activeRoomId || sending) return;
    if (typingStopTimerRef.current) {
      clearTimeout(typingStopTimerRef.current);
    }
    if (isTypingSentRef.current) {
      sendTyping(activeRoomId, false);
      isTypingSentRef.current = false;
    }
    const text = draft.trim();
    setDraft("");
    try {
      await sendMessage({ room_id: activeRoomId, message: text });
    } catch {
      setDraft(text);
      toast.error("Gagal mengirim pesan");
    }
  };

  // Current user ID for right/left bubble alignment
  const currentRoomUserId = useMemo(() => {
    if (!Array.isArray(chatRoomsData) || !activeRoomId) return "";
    const room = (
      chatRoomsData as unknown as Array<Record<string, unknown>>
    ).find((r) => String(r.ID ?? r.id ?? "") === activeRoomId);
    return String(room?.UserID ?? room?.user_id ?? "");
  }, [chatRoomsData, activeRoomId]);

  const isLoadingInitial = loadingDoctors && loadingRooms;
  const activeDoctorOnline = activeSession
    ? isUserOnline(activeSession.doctorId)
    : false;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="-mb-8 h-[calc(100vh-5.75rem)] min-h-[480px] flex overflow-hidden rounded-3xl border border-border bg-white shadow-[0_10px_30px_rgba(20,20,19,0.06)]"
    >
      {/* LEFT PANE: DOCTOR SESSION LIST */}
      <aside
        className={`${
          mobileShowChat ? "hidden md:flex" : "flex"
        } w-full md:w-[310px] lg:w-[340px] shrink-0 flex-col border-r border-border bg-white`}
      >
        {/* Top Search & Count */}
        <div className="p-4 border-b border-border/80 space-y-3">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-extrabold text-[#141413] tracking-tight">
              Sesi Konsultasi
            </h1>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl bg-[#F6F6F3] border border-transparent focus-within:border-[#141413]/30 focus-within:bg-white px-3.5 h-10 transition-colors">
            <Search className="h-4 w-4 text-muted-foreground shrink-0" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari dokter..."
              className="w-full bg-transparent text-sm text-[#141413] placeholder:text-muted-foreground outline-none"
            />
          </div>
        </div>

        {/* Session List */}
        <div className="chat-scrollbar flex-1 overflow-y-auto p-3 space-y-1.5">
          {isLoadingInitial ? (
            <div className="flex flex-col items-center justify-center py-14 text-muted-foreground gap-2 text-xs font-medium">
              <Loader2 className="h-5 w-5 animate-spin text-[#141413]" />
              Memuat daftar dokter...
            </div>
          ) : sessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 px-4 text-center">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFE766] text-[#141413]">
                <Stethoscope className="h-5 w-5" strokeWidth={2.2} />
              </div>
              <p className="text-sm font-bold text-[#141413]">
                Dokter tidak ditemukan
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Coba ubah kata kunci pencarianmu.
              </p>
            </div>
          ) : (
            sessions.map((item) => {
              const isActive = item.doctorId === selectedDoctorId;
              return (
                <button
                  key={item.doctorId}
                  type="button"
                  onClick={() => void handleSelectDoctor(item)}
                  className={`w-full flex items-center gap-3 rounded-2xl p-3 text-left transition-all cursor-pointer ${
                    isActive
                      ? "bg-[#FFE766]/50 border border-[#F0D75A]"
                      : "border border-transparent hover:bg-[#F6F6F3]"
                  }`}
                >
                  <DoctorAvatar
                    name={item.name}
                    avatar={item.avatar}
                    active={isActive}
                    online={isUserOnline(item.doctorId)}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-extrabold text-[#141413] truncate">
                        {item.name}
                      </p>
                      {item.lastUpdated && (
                        <span className="text-[11px] font-medium text-muted-foreground tabular-nums shrink-0">
                          {formatShortTime(item.lastUpdated)}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground truncate">
                      {item.hasRoom
                        ? "Sesi konsultasi aktif"
                        : "Mulai sesi konsultasi"}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* RIGHT PANE: FULL-HEIGHT ACTIVE CONVERSATION */}
      <section
        className={`${
          mobileShowChat ? "flex" : "hidden md:flex"
        } flex-1 min-w-0 flex-col bg-[#FAF9F5] dark:bg-[#17171B]`}
      >
        {!activeSession ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFE766] border border-[#F0D75A] text-[#141413]">
              <MessageCircle className="h-6 w-6" strokeWidth={2.2} />
            </div>
            <h2 className="text-lg font-extrabold text-[#141413]">
              Pilih Sesi Konsultasi
            </h2>
            <p className="mt-1 max-w-xs text-xs text-muted-foreground leading-relaxed">
              Pilih salah satu dokter di panel kiri untuk memulai atau
              melanjutkan percakapan konsultasi.
            </p>
          </div>
        ) : (
          <>
            {/* Active Doctor Header */}
            <div className="flex items-center justify-between gap-3 border-b border-border bg-white px-5 py-3.5 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileShowChat(false)}
                  aria-label="Kembali ke daftar dokter"
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F6F6F3] text-[#141413] md:hidden cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>

                <DoctorAvatar
                  name={activeSession.name}
                  avatar={activeSession.avatar}
                  active
                  online={activeDoctorOnline}
                />

                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-extrabold text-[#141413] truncate">
                    {activeSession.name}
                  </h2>
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                    {peerTyping ? (
                      <span className="font-semibold text-[#141413]">
                        Mengetik...
                      </span>
                    ) : activeDoctorOnline ? (
                      <>
                        <span className="h-2 w-2 rounded-full bg-[#15803D]" />
                        <span className="font-semibold text-[#15803D]">
                          Online
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="h-2 w-2 rounded-full bg-[#B5B2AA]" />
                        <span>Offline</span>
                      </>
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* Message Canvas with subtle dot pattern */}
            <div
              ref={messagesScrollRef}
              className="chat-scrollbar chat-dot-canvas flex-1 overflow-y-auto px-4 sm:px-8 py-5 space-y-3.5"
            >
              {openingRoom || loadingMessages ? (
                <div className="flex h-full items-center justify-center text-xs font-medium text-muted-foreground gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-[#141413]" />
                  Memuat percakapan...
                </div>
              ) : messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center gap-2 py-8">
                  <span className="rounded-full bg-white border border-border px-3.5 py-1 text-xs font-bold text-muted-foreground shadow-2xs">
                    Mulai Percakapan
                  </span>
                  <p className="max-w-xs text-xs text-muted-foreground leading-relaxed mt-1">
                    Sampaikan keluhan, pertanyaan gizi, atau hasil analisis
                    harianmu kepada {activeSession.name}.
                  </p>
                </div>
              ) : (
                <motion.div
                  key={activeRoomId}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className="space-y-5"
                >
                  {groupedMessages.map((group) => (
                    <div key={group.dayKey} className="space-y-3.5">
                      {/* WhatsApp-style Daily Divider Pill (skip Hari Ini to avoid clutter/overlap) */}
                      {group.label !== "Hari Ini" && (
                        <div className="flex justify-center">
                          <span className="rounded-full bg-white/95 border border-border/80 px-3.5 py-1 text-[11px] font-bold text-muted-foreground shadow-2xs">
                            {group.label}
                          </span>
                        </div>
                      )}

                      <AnimatePresence initial={false}>
                        {group.items.map((msg) => {
                          const rawMsg = msg as unknown as Record<
                            string,
                            unknown
                          >;
                          const senderId = String(
                            rawMsg.SenderID ?? rawMsg.sender_id ?? ""
                          );
                          const isUser = currentRoomUserId
                            ? senderId === currentRoomUserId
                            : senderId !== activeSession.doctorId;
                          const msgText = String(
                            rawMsg.Message ?? rawMsg.message ?? ""
                          );
                          const msgTime = String(
                            rawMsg.CreatedAt ?? rawMsg.created_at ?? ""
                          );

                          return (
                            <motion.div
                              key={String(rawMsg.ID ?? rawMsg.id ?? msgTime)}
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.18, ease: "easeOut" }}
                              className={`flex items-end gap-2.5 ${
                                isUser ? "justify-end" : "justify-start"
                              }`}
                            >
                              {!isUser && (
                                <DoctorAvatar
                                  name={activeSession.name}
                                  avatar={activeSession.avatar}
                                  online={activeDoctorOnline}
                                  size="sm"
                                />
                              )}

                              <div
                                className={`max-w-[78%] sm:max-w-[68%] rounded-2xl px-4 py-3 ${
                                  isUser
                                    ? "bg-[#FFE766] border border-[#F0D75A] text-[#141413] rounded-br-sm shadow-[0_3px_12px_rgba(20,20,19,0.06)]"
                                    : "bg-white border border-border text-[#141413] rounded-bl-sm shadow-[0_3px_12px_rgba(20,20,19,0.04)]"
                                }`}
                              >
                                <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">
                                  {msgText}
                                </p>
                                <div
                                  className={`mt-1.5 flex items-center justify-end gap-1 text-[11px] font-medium tabular-nums ${
                                    isUser
                                      ? "text-[#141413]/70"
                                      : "text-muted-foreground"
                                  }`}
                                >
                                  <span>{formatShortTime(msgTime)}</span>
                                  {isUser && (
                                    <CheckCheck className="h-3.5 w-3.5" />
                                  )}
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </div>
                  ))}

                  {/* Real-time Typing Indicator Bubble */}
                  {peerTyping && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-end gap-2.5"
                    >
                      <DoctorAvatar
                        name={activeSession.name}
                        avatar={activeSession.avatar}
                        online={activeDoctorOnline}
                        size="sm"
                      />
                      <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm bg-white border border-border px-4 py-3 shadow-[0_3px_12px_rgba(20,20,19,0.04)]">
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
                    </motion.div>
                  )}
                </motion.div>
              )}
            </div>

            {/* Bottom Composer */}
            <form
              onSubmit={handleSend}
              className="flex items-center gap-2.5 border-t border-border bg-white px-5 py-3.5 shrink-0"
            >
              <input
                value={draft}
                onChange={(e) => handleDraftChange(e.target.value)}
                disabled={!activeRoomId || sending}
                placeholder={`Tulis pesan untuk ${activeSession.name}...`}
                className="flex-1 h-11 rounded-2xl bg-[#F6F6F3] border border-transparent focus:border-[#141413]/35 focus:bg-white px-4 text-sm text-[#141413] placeholder:text-muted-foreground outline-none transition-colors disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!draft.trim() || !activeRoomId || sending}
                aria-label="Kirim pesan"
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-colors cursor-pointer ${
                  draft.trim() && activeRoomId && !sending
                    ? "bg-[#141413] text-[#FFE766] hover:bg-[#2A2A28]"
                    : "bg-[#ECECE8] text-muted-foreground cursor-not-allowed"
                }`}
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" strokeWidth={2.2} />
                )}
              </button>
            </form>
          </>
        )}
      </section>
    </motion.div>
  );
}
