"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@tanstack/react-store";
import { AnimatePresence, motion } from "motion/react";
import {
  Bell,
  Scan,
  Sparkles,
  MessageCircle,
  Activity,
  CheckCheck,
} from "lucide-react";
import { useRealtimeEvent } from "@/providers/RealtimeProvider";
import { userStore } from "@/common/lib/store";

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  href: string;
  type: "scan" | "insight" | "consult" | "strava";
  createdAt: string;
  read: boolean;
}

function formatNotifTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Baru saja";
  const diffMin = Math.floor((Date.now() - d.getTime()) / 60_000);
  if (diffMin < 1) return "Baru saja";
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  return d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

export function NotificationDropdown() {
  const router = useRouter();
  const currentUser = useStore(userStore);
  const isDoctor = currentUser?.role === "DOCTOR";

  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);

  // Seed initial notification strictly by role (doctors NEVER receive user nutrition reminders)
  useEffect(() => {
    if (!currentUser?.role) return;
    if (currentUser.role === "DOCTOR") {
      setItems((prev) => prev.filter((item) => item.type === "consult"));
    } else {
      setItems((prev) =>
        prev.length > 0
          ? prev
          : [
              {
                id: "welcome-notif",
                title: "Pengingat Gizi Harian",
                body: "Jangan lupa catat atau scan makananmu hari ini agar skor AI tetap akurat.",
                href: "/dashboard/scanmakanan",
                type: "scan",
                createdAt: new Date().toISOString(),
                read: false,
              },
            ]
      );
    }
  }, [currentUser?.role]);

  const pushNotif = useCallback(
    (entry: Omit<NotificationItem, "id" | "createdAt" | "read">) => {
      setItems((prev) => [
        {
          ...entry,
          id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          createdAt: new Date().toISOString(),
          read: false,
        },
        ...prev.slice(0, 14),
      ]);
    },
    []
  );

  // User-only realtime notifications (ignored for DOCTOR role)
  useRealtimeEvent("foodscan:updated", () => {
    if (isDoctor) return;
    pushNotif({
      title: "Hasil Scan Makanan Selesai",
      body: "Analisis kalori dan makronutrisi dari fotomu sudah siap dilihat.",
      href: "/dashboard/scanmakanan",
      type: "scan",
    });
  });

  useRealtimeEvent("insight:updated", () => {
    if (isDoctor) return;
    pushNotif({
      title: "Skor Kesehatan AI Diperbarui",
      body: "Ringkasan kesehatan harianmu sudah diperbarui oleh NutriOne AI.",
      href: "/dashboard",
      type: "insight",
    });
  });

  useRealtimeEvent("strava:connected", () => {
    if (isDoctor) return;
    pushNotif({
      title: "Strava Terhubung",
      body: "Akun Strava berhasil disambungkan dengan NutriOne.",
      href: "/dashboard/strava",
      type: "strava",
    });
  });

  // Consultation notification (tailored per role)
  useRealtimeEvent("consult:message", () => {
    pushNotif(
      isDoctor
        ? {
            title: "Pesan Baru dari Pasien",
            body: "Ada pesan konsultasi baru yang menunggu balasanmu.",
            href: "/dashboard/dokter/konsultasi",
            type: "consult",
          }
        : {
            title: "Pesan Baru di Konsultasi",
            body: "Ada balasan baru di ruang konsultasi doktermu.",
            href: "/dashboard/konsultasi",
            type: "consult",
          }
    );
  });

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const unreadCount = items.filter((i) => !i.read).length;

  const markAllRead = () => {
    setItems((prev) => prev.map((i) => ({ ...i, read: true })));
  };

  const handleClickItem = (item: NotificationItem) => {
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, read: true } : i))
    );
    setOpen(false);
    router.push(item.href);
  };

  const getIcon = (type: NotificationItem["type"]) => {
    switch (type) {
      case "scan":
        return <Scan className="h-4 w-4" strokeWidth={2.2} />;
      case "insight":
        return <Sparkles className="h-4 w-4" strokeWidth={2.2} />;
      case "consult":
        return <MessageCircle className="h-4 w-4" strokeWidth={2.2} />;
      case "strava":
        return <Activity className="h-4 w-4" strokeWidth={2.2} />;
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Notifikasi"
        title="Notifikasi"
        className={`group relative flex h-10 w-10 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
          open
            ? "bg-[#FFE766] border-[#F0D75A] text-[#141413]"
            : "border-border bg-white text-[#141413] hover:bg-secondary"
        }`}
      >
        <Bell
          className="h-[18px] w-[18px] transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-12"
          strokeWidth={2.1}
        />
        {unreadCount > 0 && (
          <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#FC4C02] ring-2 ring-white dark:ring-[#242429]" />
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="absolute right-0 mt-2 w-80 sm:w-96 z-50 rounded-3xl border border-border bg-white shadow-[0_16px_40px_rgba(20,20,19,0.16)] overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-border/80">
              <h3 className="text-sm font-extrabold text-[#141413]">
                Notifikasi
              </h3>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground hover:text-[#141413] transition-colors cursor-pointer"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Tandai dibaca
                </button>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto chat-scrollbar divide-y divide-border/60">
              {items.length === 0 ? (
                <div className="py-10 px-4 text-center space-y-1">
                  <p className="text-xs font-bold text-[#141413]">
                    Belum ada notifikasi baru
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {isDoctor
                      ? "Pesan masuk dari pasien akan muncul di sini."
                      : "Aktivitas terbarumu akan muncul di sini."}
                  </p>
                </div>
              ) : (
                items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleClickItem(item)}
                    className={`w-full flex items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#F6F6F3] cursor-pointer ${
                      item.read ? "opacity-75" : ""
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        item.read
                          ? "bg-[#F6F6F3] text-muted-foreground"
                          : "bg-[#FFE766] text-[#141413]"
                      }`}
                    >
                      {getIcon(item.type)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-extrabold text-[#141413] truncate">
                          {item.title}
                        </p>
                        <span className="text-[10px] text-muted-foreground shrink-0">
                          {formatNotifTime(item.createdAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed line-clamp-2">
                        {item.body}
                      </p>
                    </div>
                    {!item.read && (
                      <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#FC4C02]" />
                    )}
                  </button>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
