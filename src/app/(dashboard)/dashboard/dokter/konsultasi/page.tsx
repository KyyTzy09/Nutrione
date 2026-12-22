"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useStore } from "@tanstack/react-store";
import { AnimatePresence, motion } from "motion/react";
import {
  Send,
  Search,
  MessageCircle,
  ArrowLeft,
  Ruler,
  Weight,
  Scale,
  Activity,
  Loader2,
} from "lucide-react";

import { userStore } from "@/common/lib/store";
import DoctorChatService from "@/services/DoctorChatService";
import {
  useCreateDoctorMessage,
  useGetMessagesByRoomID,
} from "@/hooks/useDoctorChatMessage";
import { useRealtime, useRealtimeEvent } from "@/providers/RealtimeProvider";
import { groupMessagesByDate } from "@/lib/chat-date";
import { DoctorChatMessageDto } from "@/common/dto/doctorChatDto";

interface PatientProfileSummary {
  height_cm?: number;
  weight_kg?: number;
  activity_level?: string;
  avatar?: string;
}

interface NormalizedPatientRoom {
  roomId: string;
  patientId: string;
  patientName: string;
  patientEmail: string;
  patientAvatar?: string;
  profile?: PatientProfileSummary;
  updatedAt?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function calcBMI(heightCm?: number, weightKg?: number): string | null {
  if (!heightCm || !weightKg || heightCm <= 0 || weightKg <= 0) return null;
  const h = heightCm / 100;
  return (weightKg / (h * h)).toFixed(1);
}

function formatTimeHHMM(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function formatShortDate(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return formatTimeHHMM(iso);
  }
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

export default function DoctorKonsultasiPage() {
  const currentUser = useStore(userStore);
  const queryClient = useQueryClient();
  const { joinConsultRoom, leaveConsultRoom, isUserOnline, sendTyping } =
    useRealtime();

  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [inputText, setInputText] = useState("");
  const [remoteTyping, setRemoteTyping] = useState(false);
  const [activityTimestamps, setActivityTimestamps] = useState<
    Record<string, number>
  >({});

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingEmitRef = useRef<number>(0);

  const { data: roomsResp, isLoading: loadingRooms } = useQuery({
    queryKey: ["doctor-portal-rooms"],
    queryFn: () => DoctorChatService.GetAllUserDoctorChatRooms(),
    retry: false,
    staleTime: 20_000,
  });

  const rooms: NormalizedPatientRoom[] = useMemo(() => {
    const rawList = Array.isArray(roomsResp?.data) ? roomsResp.data : [];
    const mapped = rawList.map((item) => {
      const r = item as unknown as Record<string, unknown>;
      const userObj = (r.User ?? r.user ?? {}) as Record<string, unknown>;
      const profileObj = (userObj.Profile ??
        userObj.profile ??
        {}) as Record<string, unknown>;

      const roomId = String(r.ID ?? r.id ?? "");
      const patientId = String(
        r.UserID ?? r.user_id ?? userObj.ID ?? userObj.id ?? ""
      );
      const patientName = String(
        userObj.FullName ??
          userObj.full_name ??
          userObj.name ??
          "Pasien NutriOne"
      );
      const patientEmail = String(userObj.Email ?? userObj.email ?? "");
      const patientAvatar =
        typeof (profileObj.Avatar ?? profileObj.avatar) === "string"
          ? String(profileObj.Avatar ?? profileObj.avatar)
          : undefined;

      return {
        roomId,
        patientId,
        patientName,
        patientEmail,
        patientAvatar,
        profile: {
          height_cm:
            Number(profileObj.HeightCM ?? profileObj.height_cm ?? 0) ||
            undefined,
          weight_kg:
            Number(profileObj.WeightKG ?? profileObj.weight_kg ?? 0) ||
            undefined,
          activity_level:
            typeof (profileObj.ActivityLevel ?? profileObj.activity_level) ===
            "string"
              ? String(profileObj.ActivityLevel ?? profileObj.activity_level)
              : undefined,
          avatar: patientAvatar,
        },
        updatedAt: String(
          r.last_message_at ??
            r.LastMessageAt ??
            r.UpdatedAt ??
            r.updated_at ??
            r.CreatedAt ??
            r.created_at ??
            ""
        ),
      };
    });

    // Always sort newest/most recently active patient sessions first
    return mapped.sort((a, b) => {
      const tA =
        activityTimestamps[a.roomId] ??
        (a.updatedAt ? new Date(a.updatedAt).getTime() : 0);
      const tB =
        activityTimestamps[b.roomId] ??
        (b.updatedAt ? new Date(b.updatedAt).getTime() : 0);
      return tB - tA;
    });
  }, [roomsResp, activityTimestamps]);

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rooms;
    return rooms.filter(
      (r) =>
        r.patientName.toLowerCase().includes(q) ||
        r.patientEmail.toLowerCase().includes(q)
    );
  }, [rooms, searchQuery]);

  const activeRoom = useMemo(
    () => rooms.find((r) => r.roomId === selectedRoomId) ?? null,
    [rooms, selectedRoomId]
  );

  // Join / Leave WebSocket consult room
  useEffect(() => {
    if (!selectedRoomId) return;
    setRemoteTyping(false);
    joinConsultRoom(selectedRoomId);
    return () => {
      leaveConsultRoom(selectedRoomId);
    };
  }, [selectedRoomId, joinConsultRoom, leaveConsultRoom]);

  const { data: rawMessages = [], isLoading: loadingMessages } =
    useGetMessagesByRoomID(selectedRoomId || "");
  const createMessage = useCreateDoctorMessage();

  const handleIncomingConsultMessage = useCallback(
    (payload: unknown) => {
      if (!payload || typeof payload !== "object") return;
      const msg = payload as Record<string, unknown>;
      const msgRoomId = String(msg.RoomID ?? msg.room_id ?? "");
      if (!msgRoomId) return;

      // Bump session to top when new message arrives
      setActivityTimestamps((prev) => ({ ...prev, [msgRoomId]: Date.now() }));

      const msgId = String(msg.ID ?? msg.id ?? "");
      queryClient.setQueryData<DoctorChatMessageDto[]>(
        ["doctor-messages", msgRoomId],
        (prev = []) => {
          const exists = prev.some((m) => {
            const raw = m as unknown as Record<string, unknown>;
            return String(raw.ID ?? raw.id ?? "") === msgId;
          });
          if (exists) return prev;
          return [...prev, payload as DoctorChatMessageDto];
        }
      );

      if (msgRoomId === selectedRoomId) {
        setRemoteTyping(false);
      }
    },
    [queryClient, selectedRoomId]
  );

  useRealtimeEvent("consult:message", handleIncomingConsultMessage);

  const handleTypingEvent = useCallback(
    (payload: unknown) => {
      if (!payload || typeof payload !== "object") return;
      const data = payload as Record<string, unknown>;
      const roomId = String(data.room_id ?? "");
      const senderId = String(data.user_id ?? "");
      const isTyping = Boolean(data.typing ?? data.is_typing);
      if (roomId !== selectedRoomId || senderId === currentUser?.id) return;

      setRemoteTyping(isTyping);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (isTyping) {
        typingTimeoutRef.current = setTimeout(() => {
          setRemoteTyping(false);
        }, 3500);
      }
    },
    [selectedRoomId, currentUser?.id]
  );

  useRealtimeEvent("consult:typing", handleTypingEvent);

  const groupedMessages = useMemo(() => {
    const normalized = rawMessages.map((m) => {
      const raw = m as unknown as Record<string, unknown>;
      return {
        id: String(raw.ID ?? raw.id ?? ""),
        senderId: String(raw.SenderID ?? raw.sender_id ?? ""),
        message: String(raw.Message ?? raw.message ?? ""),
        createdAt: String(
          raw.CreatedAt ?? raw.created_at ?? new Date().toISOString()
        ),
      };
    });
    return groupMessagesByDate(normalized, (m) => m.createdAt);
  }, [rawMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [rawMessages.length, remoteTyping, selectedRoomId]);

  const handleSelectRoom = (roomId: string) => {
    setSelectedRoomId(roomId);
    setMobileShowChat(true);
  };

  const handleInputChange = (val: string) => {
    setInputText(val);
    if (!selectedRoomId) return;
    const now = Date.now();
    if (val.trim().length > 0 && now - lastTypingEmitRef.current > 1500) {
      lastTypingEmitRef.current = now;
      sendTyping(selectedRoomId, true);
    } else if (val.trim().length === 0) {
      sendTyping(selectedRoomId, false);
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const text = inputText.trim();
    if (!text || !selectedRoomId) return;

    setInputText("");
    sendTyping(selectedRoomId, false);
    setActivityTimestamps((prev) => ({
      ...prev,
      [selectedRoomId]: Date.now(),
    }));
    createMessage.mutate({
      room_id: selectedRoomId,
      message: text,
    });
  };

  const patientOnline = activeRoom ? isUserOnline(activeRoom.patientId) : false;
  const activeBMI = activeRoom
    ? calcBMI(activeRoom.profile?.height_cm, activeRoom.profile?.weight_kg)
    : null;

  return (
    <div className="h-[calc(100vh-5.5rem)] pt-2">
      <div className="h-full rounded-3xl bg-white border border-border shadow-[0_12px_32px_rgba(20,20,19,0.07)] overflow-hidden flex">
        {/* LEFT PANE: PATIENT CONSULTATION SESSIONS */}
        <aside
          className={`${
            mobileShowChat ? "hidden md:flex" : "flex"
          } w-full md:w-80 lg:w-[340px] shrink-0 flex-col border-r border-border bg-white`}
        >
          <div className="p-4 border-b border-border space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFE766] text-[#141413]">
                <MessageCircle className="h-4 w-4" strokeWidth={2.3} />
              </span>
              <div>
                <h1 className="text-base font-extrabold text-[#141413]">
                  Konsultasi
                </h1>
                <p className="text-[11px] text-muted-foreground">
                  {rooms.length} sesi pasien aktif
                </p>
              </div>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama pasien..."
                className="h-10 w-full rounded-xl border border-border bg-[#F6F6F3] pl-9 pr-3 text-xs font-medium text-[#141413] placeholder:text-muted-foreground focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#141413]/15"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto chat-scrollbar p-2.5 space-y-1.5">
            {loadingRooms ? (
              <div className="space-y-2 p-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-16 rounded-2xl bg-[#F6F6F3] animate-pulse"
                  />
                ))}
              </div>
            ) : filteredRooms.length === 0 ? (
              <div className="py-14 px-4 text-center space-y-1.5">
                <p className="text-sm font-extrabold text-[#141413]">
                  Belum ada sesi pasien
                </p>
                <p className="text-xs text-muted-foreground">
                  Pasien yang memulai konsultasi akan otomatis muncul di sini.
                </p>
              </div>
            ) : (
              filteredRooms.map((room) => {
                const isSelected = room.roomId === selectedRoomId;
                const online = isUserOnline(room.patientId);

                return (
                  <button
                    key={room.roomId}
                    type="button"
                    onClick={() => handleSelectRoom(room.roomId)}
                    className={`w-full flex items-center gap-3 rounded-2xl p-3 text-left transition-all cursor-pointer ${
                      isSelected
                        ? "bg-[#141413] text-white shadow-sm"
                        : "hover:bg-[#F6F6F3] text-[#141413]"
                    }`}
                  >
                    <div className="relative shrink-0">
                      {room.patientAvatar ? (
                        <img
                          src={room.patientAvatar}
                          alt={room.patientName}
                          className="h-11 w-11 rounded-2xl object-cover"
                        />
                      ) : (
                        <div
                          className={`flex h-11 w-11 items-center justify-center rounded-2xl text-xs font-extrabold ${
                            isSelected
                              ? "bg-[#FFE766] text-[#141413]"
                              : "bg-[#F6F6F3] text-[#141413] border border-border"
                          }`}
                        >
                          {getInitials(room.patientName)}
                        </div>
                      )}
                      {online && (
                        <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-[#22C55E] ring-2 ring-white" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-extrabold truncate">
                          {room.patientName}
                        </p>
                        <span
                          className={`text-[10px] font-semibold shrink-0 ${
                            isSelected
                              ? "text-white/60"
                              : "text-muted-foreground"
                          }`}
                        >
                          {formatShortDate(room.updatedAt)}
                        </span>
                      </div>
                      <p
                        className={`text-xs truncate mt-0.5 ${
                          isSelected
                            ? "text-[#FFE766]"
                            : "text-muted-foreground"
                        }`}
                      >
                        {online
                          ? "Online"
                          : room.patientEmail || "Sesi konsultasi aktif"}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* RIGHT PANE: ACTIVE PATIENT CHAT WORKSPACE */}
        <section
          className={`${
            mobileShowChat ? "flex" : "hidden md:flex"
          } flex-1 flex-col min-w-0 bg-[#FAF9F5] dark:bg-[#17171B]`}
        >
          {!activeRoom ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
              <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[#FFE766] border border-[#F0D75A] text-[#141413]">
                <MessageCircle className="h-8 w-8" strokeWidth={2.2} />
              </div>
              <h2 className="text-lg font-extrabold text-[#141413]">
                Pilih Sesi Pasien
              </h2>
              <p className="text-xs text-muted-foreground max-w-xs">
                Pilih pasien dari daftar untuk melihat ringkasan fisik dan
                membalas pesan konsultasi.
              </p>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="bg-white border-b border-border px-5 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileShowChat(false)}
                    aria-label="Kembali ke daftar pasien"
                    className="md:hidden flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F6F6F3] text-[#141413] cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>

                  <div className="relative shrink-0">
                    {activeRoom.patientAvatar ? (
                      <img
                        src={activeRoom.patientAvatar}
                        alt={activeRoom.patientName}
                        className="h-10 w-10 rounded-2xl object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#141413] text-xs font-extrabold text-[#FFE766]">
                        {getInitials(activeRoom.patientName)}
                      </div>
                    )}
                    {patientOnline && (
                      <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-[#22C55E] ring-2 ring-white" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <h2 className="text-sm font-extrabold text-[#141413] truncate">
                      {activeRoom.patientName}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {remoteTyping ? (
                        <span className="font-bold text-[#141413]">
                          Mengetik...
                        </span>
                      ) : patientOnline ? (
                        <span className="font-semibold text-[#15803D]">
                          Online
                        </span>
                      ) : (
                        "Offline"
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* Compact Patient Health Summary Strip */}
              {(activeRoom.profile?.height_cm ||
                activeRoom.profile?.weight_kg ||
                activeRoom.profile?.activity_level) && (
                <div className="bg-white/90 border-b border-border px-5 py-2.5 flex flex-wrap items-center gap-4 text-xs">
                  {activeRoom.profile?.height_cm && (
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#141413]">
                      <Ruler className="h-3.5 w-3.5 text-muted-foreground" />
                      {activeRoom.profile.height_cm} cm
                    </span>
                  )}
                  {activeRoom.profile?.weight_kg && (
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#141413]">
                      <Weight className="h-3.5 w-3.5 text-muted-foreground" />
                      {activeRoom.profile.weight_kg} kg
                    </span>
                  )}
                  {activeBMI && (
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#141413]">
                      <Scale className="h-3.5 w-3.5 text-muted-foreground" />
                      BMI {activeBMI}
                    </span>
                  )}
                  {activeRoom.profile?.activity_level && (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-muted-foreground">
                      <Activity className="h-3.5 w-3.5" />
                      {activeRoom.profile.activity_level}
                    </span>
                  )}
                </div>
              )}

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto chat-scrollbar chat-dot-canvas px-5 py-4 space-y-5">
                {loadingMessages ? (
                  <div className="flex h-full items-center justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-[#141413]" />
                  </div>
                ) : groupedMessages.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center space-y-1.5">
                    <p className="text-sm font-extrabold text-[#141413]">
                      Belum ada pesan di sesi ini
                    </p>
                    <p className="text-xs text-muted-foreground max-w-xs">
                      Sapa pasien untuk memulai sesi konsultasi gizi.
                    </p>
                  </div>
                ) : (
                  groupedMessages.map((group) => (
                    <div key={group.dayKey} className="space-y-3">
                      {group.label !== "Hari Ini" && (
                        <div className="flex justify-center">
                          <span className="rounded-full bg-white border border-border px-3 py-1 text-[11px] font-bold text-muted-foreground shadow-xs">
                            {group.label}
                          </span>
                        </div>
                      )}

                      {group.items.map((msg) => {
                        const isMine = msg.senderId === currentUser?.id;
                        return (
                          <motion.div
                            key={msg.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.18 }}
                            className={`flex ${
                              isMine ? "justify-end" : "justify-start"
                            }`}
                          >
                            <div
                              className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                                isMine
                                  ? "bg-[#FFE766] border border-[#F0D75A] text-[#141413] rounded-br-md"
                                  : "bg-white dark:!bg-[#2B2B34] border border-border dark:border-[#434352] text-[#141413] rounded-bl-md"
                              }`}
                            >
                              <p className="whitespace-pre-wrap leading-relaxed">
                                {msg.message}
                              </p>
                              <p
                                className={`mt-1 text-[10px] text-right ${
                                  isMine
                                    ? "text-[#141413]/70"
                                    : "text-muted-foreground"
                                }`}
                              >
                                {formatTimeHHMM(msg.createdAt)}
                              </p>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  ))
                )}

                <AnimatePresence>
                  {remoteTyping && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      className="flex justify-start"
                    >
                      <div className="rounded-2xl rounded-bl-md bg-white dark:!bg-[#2B2B34] border border-border px-4 py-2.5 text-xs font-semibold text-muted-foreground">
                        {activeRoom.patientName} sedang mengetik...
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div ref={messagesEndRef} />
              </div>

              {/* Input Bar */}
              <form
                onSubmit={handleSend}
                className="bg-white border-t border-border p-3.5 flex items-center gap-2.5"
              >
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => handleInputChange(e.target.value)}
                  placeholder="Tulis balasan untuk pasien..."
                  className="h-11 flex-1 rounded-2xl border border-border bg-[#F6F6F3] px-4 text-sm text-[#141413] placeholder:text-muted-foreground focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#141413]/20"
                />
                <button
                  type="submit"
                  disabled={!inputText.trim() || createMessage.isPending}
                  aria-label="Kirim pesan"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFE766] border border-[#F0D75A] hover:bg-[#F5D63D] text-[#141413] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Send className="h-4 w-4" strokeWidth={2.3} />
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
