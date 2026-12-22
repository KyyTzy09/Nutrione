"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { WsBaseURL } from "@/common/constants/api_base_url";
import { getCookies } from "@/lib/cookie";
import { useStore } from "@tanstack/react-store";
import { userStore } from "@/common/lib/store";

export type RealtimeCommandEvent =
  | "join:room"
  | "leave:room"
  | "join:consult-room"
  | "leave:consult-room"
  | "typing:start"
  | "typing:stop";

export interface RealtimeCommand {
  event: RealtimeCommandEvent;
  room: string;
}

export interface RealtimeMessage<T = unknown> {
  event: string;
  room: string;
  payload: T;
}

type RealtimeHandler<T = unknown> = (payload: T, room?: string) => void;

interface RealtimeContextValue {
  connected: boolean;
  isUserOnline: (userId: string) => boolean;
  send: (command: RealtimeCommand) => void;
  sendTyping: (room: string, typing: boolean) => void;
  joinRoom: (room: string) => void;
  leaveRoom: (room: string) => void;
  joinConsultRoom: (room: string) => void;
  leaveConsultRoom: (room: string) => void;
  subscribe: <T = unknown>(
    eventName: string,
    handler: RealtimeHandler<T>
  ) => () => void;
}

const RealtimeContext = createContext<RealtimeContextValue | undefined>(
  undefined
);

const INITIAL_BACKOFF_MS = 1000;
const MAX_BACKOFF_MS = 10000;

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const currentUser = useStore(userStore);
  const activeUserId = currentUser?.id || "";
  const [connected, setConnected] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(
    () => new Set()
  );

  const wsRef = useRef<WebSocket | null>(null);
  const handlersRef = useRef<Map<string, Set<RealtimeHandler>>>(new Map());
  const joinedRoomsRef = useRef<Set<string>>(new Set());
  const joinedConsultRoomsRef = useRef<Set<string>>(new Set());

  const sendRaw = useCallback((command: RealtimeCommand) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(command));
    }
  }, []);

  const sendTyping = useCallback(
    (room: string, typing: boolean) => {
      if (!room) return;
      sendRaw({ event: typing ? "typing:start" : "typing:stop", room });
    },
    [sendRaw]
  );

  const isUserOnline = useCallback(
    (userId: string) => {
      if (!userId) return false;
      return onlineUserIds.has(userId);
    },
    [onlineUserIds]
  );

  const joinRoom = useCallback(
    (room: string) => {
      if (!room) return;
      joinedRoomsRef.current.add(room);
      sendRaw({ event: "join:room", room });
    },
    [sendRaw]
  );

  const leaveRoom = useCallback(
    (room: string) => {
      if (!room) return;
      joinedRoomsRef.current.delete(room);
      sendRaw({ event: "leave:room", room });
    },
    [sendRaw]
  );

  const joinConsultRoom = useCallback(
    (room: string) => {
      if (!room) return;
      joinedConsultRoomsRef.current.add(room);
      sendRaw({ event: "join:consult-room", room });
    },
    [sendRaw]
  );

  const leaveConsultRoom = useCallback(
    (room: string) => {
      if (!room) return;
      joinedConsultRoomsRef.current.delete(room);
      sendRaw({ event: "leave:consult-room", room });
    },
    [sendRaw]
  );

  const subscribe = useCallback(
    <T = unknown>(eventName: string, handler: RealtimeHandler<T>) => {
      let set = handlersRef.current.get(eventName);
      if (!set) {
        set = new Set();
        handlersRef.current.set(eventName, set);
      }
      const wrapped = handler as RealtimeHandler;
      set.add(wrapped);

      return () => {
        const current = handlersRef.current.get(eventName);
        if (!current) return;
        current.delete(wrapped);
        if (current.size === 0) {
          handlersRef.current.delete(eventName);
        }
      };
    },
    []
  );

  useEffect(() => {
    let cancelled = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let backoffMs = INITIAL_BACKOFF_MS;

    const scheduleReconnect = () => {
      if (cancelled) return;
      const delay = backoffMs;
      backoffMs = Math.min(backoffMs * 2, MAX_BACKOFF_MS);
      reconnectTimer = setTimeout(() => {
        if (!cancelled) {
          void connect();
        }
      }, delay);
    };

    const connect = async () => {
      if (cancelled) return;

      const token = await getCookies();
      if (cancelled || !token) return;

      const url = `${WsBaseURL}?token=${encodeURIComponent(token)}`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (cancelled) {
          ws.close();
          return;
        }
        backoffMs = INITIAL_BACKOFF_MS;
        setConnected(true);

        // Re-join any active rooms after initial connect or reconnect
        joinedRoomsRef.current.forEach((room) => {
          ws.send(JSON.stringify({ event: "join:room", room }));
        });
        joinedConsultRoomsRef.current.forEach((room) => {
          ws.send(JSON.stringify({ event: "join:consult-room", room }));
        });
      };

      ws.onmessage = (event) => {
        if (cancelled) return;
        try {
          const data = JSON.parse(event.data) as RealtimeMessage;
          if (!data || typeof data.event !== "string") return;

          if (data.event === "presence:list") {
            const payload = data.payload as { user_ids?: string[] } | undefined;
            if (Array.isArray(payload?.user_ids)) {
              setOnlineUserIds(new Set(payload.user_ids));
            }
          } else if (data.event === "presence:update") {
            const payload = data.payload as
              | { user_id?: string; online?: boolean }
              | undefined;
            if (payload?.user_id) {
              setOnlineUserIds((prev) => {
                const next = new Set(prev);
                if (payload.online) {
                  next.add(payload.user_id!);
                } else {
                  next.delete(payload.user_id!);
                }
                return next;
              });
            }
          }

          const listeners = handlersRef.current.get(data.event);
          if (!listeners || listeners.size === 0) return;

          listeners.forEach((handler) => {
            handler(data.payload, data.room);
          });
        } catch (err) {
          console.error("Failed to parse WebSocket message:", err);
        }
      };

      ws.onerror = () => {
        // Error is followed by onclose, which handles reconnect
      };

      ws.onclose = () => {
        if (wsRef.current === ws) {
          wsRef.current = null;
        }
        if (!cancelled) {
          setConnected(false);
          scheduleReconnect();
        }
      };
    };

    void connect();

    return () => {
      cancelled = true;
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      const ws = wsRef.current;
      wsRef.current = null;
      if (ws) {
        ws.close();
      }
    };
  }, [activeUserId]);

  const value = useMemo<RealtimeContextValue>(
    () => ({
      connected,
      isUserOnline,
      send: sendRaw,
      sendTyping,
      joinRoom,
      leaveRoom,
      joinConsultRoom,
      leaveConsultRoom,
      subscribe,
    }),
    [
      connected,
      isUserOnline,
      sendRaw,
      sendTyping,
      joinRoom,
      leaveRoom,
      joinConsultRoom,
      leaveConsultRoom,
      subscribe,
    ]
  );

  return (
    <RealtimeContext.Provider value={value}>
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  const ctx = useContext(RealtimeContext);
  if (!ctx) {
    throw new Error("useRealtime must be used within RealtimeProvider");
  }
  return ctx;
}

export function useRealtimeEvent<T = unknown>(
  eventName: string,
  handler: (payload: T, room?: string) => void
) {
  const { subscribe } = useRealtime();
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    return subscribe<T>(eventName, (payload, room) => {
      handlerRef.current(payload, room);
    });
  }, [eventName, subscribe]);
}
