"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useStore } from "@tanstack/react-store";
import { motion } from "motion/react";
import {
  MessageCircle,
  Users,
  Radio,
  TrendingUp,
  ArrowRight,
  Sparkles,
  BarChart3,
  Clock,
} from "lucide-react";

import { userStore } from "@/common/lib/store";
import DoctorChatService from "@/services/DoctorChatService";
import { useRealtime } from "@/providers/RealtimeProvider";

type PeriodMode = "weekly" | "monthly";

interface DoctorRoomItem {
  roomId: string;
  patientId: string;
  patientName: string;
  patientEmail: string;
  createdAt: Date;
}

const DAY_LABELS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

const fadeSlideUp = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
};

export default function DoctorDashboardPage() {
  const user = useStore(userStore);
  const { isUserOnline } = useRealtime();
  const [period, setPeriod] = useState<PeriodMode>("weekly");

  const { data: roomsResp, isLoading } = useQuery({
    queryKey: ["doctor-portal-rooms"],
    queryFn: () => DoctorChatService.GetAllUserDoctorChatRooms(),
    retry: false,
    staleTime: 20_000,
  });

  const rooms: DoctorRoomItem[] = useMemo(() => {
    const rawList = Array.isArray(roomsResp?.data) ? roomsResp.data : [];
    return rawList
      .map((item) => {
        const r = item as unknown as Record<string, unknown>;
        const userObj = (r.User ?? r.user ?? {}) as Record<string, unknown>;
        const createdRaw = String(
          r.CreatedAt ?? r.created_at ?? new Date().toISOString()
        );
        const createdAt = new Date(createdRaw);
        return {
          roomId: String(r.ID ?? r.id ?? ""),
          patientId: String(
            r.UserID ?? r.user_id ?? userObj.ID ?? userObj.id ?? ""
          ),
          patientName: String(
            userObj.FullName ??
              userObj.full_name ??
              userObj.name ??
              "Pasien NutriOne"
          ),
          patientEmail: String(userObj.Email ?? userObj.email ?? ""),
          createdAt: Number.isNaN(createdAt.getTime())
            ? new Date()
            : createdAt,
        };
      })
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }, [roomsResp]);

  const stats = useMemo(() => {
    const now = new Date();
    const daysWindow = period === "weekly" ? 7 : 30;
    const cutoff = new Date(now);
    cutoff.setDate(now.getDate() - daysWindow);

    const periodRooms = rooms.filter((r) => r.createdAt >= cutoff);
    const uniquePatientsInPeriod = new Set(
      periodRooms.map((r) => r.patientId)
    ).size;
    const onlinePatients = rooms.filter((r) =>
      isUserOnline(r.patientId)
    ).length;
    const avgPerDay = (periodRooms.length / daysWindow).toFixed(1);

    // Chart buckets
    let buckets: { label: string; count: number; isCurrent: boolean }[] = [];

    if (period === "weekly") {
      buckets = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(now);
        d.setDate(now.getDate() - (6 - i));
        const dayStr = d.toDateString();
        const count = rooms.filter(
          (r) => r.createdAt.toDateString() === dayStr
        ).length;
        return {
          label: DAY_LABELS[d.getDay()],
          count,
          isCurrent: i === 6,
        };
      });
    } else {
      buckets = Array.from({ length: 4 }, (_, i) => {
        const end = new Date(now);
        end.setDate(now.getDate() - (3 - i) * 7);
        const start = new Date(end);
        start.setDate(end.getDate() - 7);
        const count = rooms.filter(
          (r) => r.createdAt > start && r.createdAt <= end
        ).length;
        return {
          label: `Minggu ${i + 1}`,
          count,
          isCurrent: i === 3,
        };
      });
    }

    const maxBucket = Math.max(...buckets.map((b) => b.count), 1);

    const summaryNote =
      periodRooms.length === 0
        ? `Belum ada sesi baru pada periode ${
            period === "weekly" ? "7 hari" : "30 hari"
          } terakhir.`
        : `Terdapat ${periodRooms.length} sesi konsultasi dari ${uniquePatientsInPeriod} pasien dalam ${
            period === "weekly" ? "7 hari" : "30 hari"
          } terakhir (rata-rata ${avgPerDay} sesi/hari).`;

    return {
      totalOpen: rooms.length,
      uniquePatientsInPeriod,
      onlinePatients,
      avgPerDay,
      buckets,
      maxBucket,
      summaryNote,
    };
  }, [rooms, period, isUserOnline]);

  const firstName = (user?.name || "Dokter").trim();

  return (
    <div className="space-y-6 pt-3 pb-6">
      {/* HEADER + PERIOD SWITCHER */}
      <motion.div
        variants={fadeSlideUp}
        initial="initial"
        animate="animate"
        transition={{ duration: 0.28 }}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
      >
        <div className="space-y-1">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141413]">
            Halo, {firstName}
          </h1>
          <p className="text-sm text-muted-foreground">
            Ringkasan sesi konsultasi pasien dan aktivitas praktik NutriOne.
          </p>
        </div>

        <div className="inline-flex w-fit items-center rounded-2xl bg-white border border-border p-1 shadow-xs">
          {(
            [
              { key: "weekly", label: "Mingguan" },
              { key: "monthly", label: "Bulanan" },
            ] as { key: PeriodMode; label: string }[]
          ).map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setPeriod(opt.key)}
              className={`rounded-xl px-4 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
                period === opt.key
                  ? "bg-[#FFE766] text-[#141413]"
                  : "text-muted-foreground hover:text-[#141413]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </motion.div>

      {/* 4 KPI SUMMARY CARDS */}
      <motion.section
        variants={fadeSlideUp}
        initial="initial"
        animate="animate"
        transition={{ duration: 0.3, delay: 0.04 }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="rounded-3xl bg-white border border-border p-5 shadow-[0_8px_24px_rgba(20,20,19,0.05)] space-y-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFE766] text-[#141413]">
            <MessageCircle className="h-5 w-5" strokeWidth={2.3} />
          </span>
          <div>
            <p className="text-xs font-semibold text-muted-foreground">
              Sesi Terbuka
            </p>
            <p className="text-2xl font-extrabold text-[#141413] tabular-nums mt-0.5">
              {isLoading ? "—" : stats.totalOpen}
            </p>
          </div>
        </div>

        <div className="rounded-3xl bg-white border border-border p-5 shadow-[0_8px_24px_rgba(20,20,19,0.05)] space-y-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#141413] text-[#FFE766]">
            <Users className="h-5 w-5" strokeWidth={2.2} />
          </span>
          <div>
            <p className="text-xs font-semibold text-muted-foreground">
              Pasien {period === "weekly" ? "Minggu Ini" : "Bulan Ini"}
            </p>
            <p className="text-2xl font-extrabold text-[#141413] tabular-nums mt-0.5">
              {isLoading ? "—" : stats.uniquePatientsInPeriod}
            </p>
          </div>
        </div>

        <div className="rounded-3xl bg-white border border-border p-5 shadow-[0_8px_24px_rgba(20,20,19,0.05)] space-y-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F0FDF4] text-[#15803D]">
            <Radio className="h-5 w-5" strokeWidth={2.2} />
          </span>
          <div>
            <p className="text-xs font-semibold text-muted-foreground">
              Pasien Online
            </p>
            <p className="text-2xl font-extrabold text-[#141413] tabular-nums mt-0.5">
              {isLoading ? "—" : stats.onlinePatients}
            </p>
          </div>
        </div>

        <div className="rounded-3xl bg-white border border-border p-5 shadow-[0_8px_24px_rgba(20,20,19,0.05)] space-y-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F6F6F3] border border-border text-[#141413]">
            <TrendingUp className="h-5 w-5" strokeWidth={2.2} />
          </span>
          <div>
            <p className="text-xs font-semibold text-muted-foreground">
              Rata-rata / Hari
            </p>
            <p className="text-2xl font-extrabold text-[#141413] tabular-nums mt-0.5">
              {isLoading ? "—" : stats.avgPerDay}
            </p>
          </div>
        </div>
      </motion.section>

      {/* MAIN 2-COLUMN BENTO */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* LEFT (7 cols): CONSULTATION TREND CHART + CONCLUSION */}
        <motion.section
          variants={fadeSlideUp}
          initial="initial"
          animate="animate"
          transition={{ duration: 0.32, delay: 0.08 }}
          className="lg:col-span-7 rounded-3xl bg-white border border-border p-6 shadow-[0_10px_30px_rgba(20,20,19,0.06)] flex flex-col justify-between gap-6"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#141413]">
                Tren Konsultasi {period === "weekly" ? "7 Hari Terakhir" : "30 Hari Terakhir"}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Jumlah sesi konsultasi pasien berdasarkan waktu dibuat
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F6F6F3] text-[#141413]">
              <BarChart3 className="h-5 w-5" strokeWidth={2.2} />
            </span>
          </div>

          {/* Bar Chart */}
          <div
            className={`grid ${
              period === "weekly" ? "grid-cols-7" : "grid-cols-4"
            } gap-3 items-end h-44 pt-4`}
          >
            {stats.buckets.map((b) => {
              const pct =
                b.count === 0
                  ? 10
                  : Math.max(18, Math.round((b.count / stats.maxBucket) * 100));
              return (
                <div
                  key={b.label}
                  className="flex flex-col items-center gap-2 h-full justify-end"
                >
                  <span className="text-xs font-extrabold text-[#141413] tabular-nums">
                    {b.count}
                  </span>
                  <div className="w-full flex-1 flex items-end justify-center">
                    <div
                      className={`w-full max-w-[36px] rounded-t-xl transition-all duration-300 ${
                        b.isCurrent
                          ? "bg-[#FFE766] border border-[#F0D75A]"
                          : b.count > 0
                          ? "bg-[#141413]"
                          : "bg-[#F6F6F3] border border-border/60"
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-muted-foreground">
                    {b.label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Automated Conclusion Strip */}
          <div className="rounded-2xl bg-[#F6F6F3] border border-border/70 p-4 flex items-start gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FFE766] text-[#141413]">
              <Clock className="h-4 w-4" strokeWidth={2.3} />
            </span>
            <div className="space-y-0.5">
              <p className="text-xs font-extrabold text-[#141413]">
                Kesimpulan {period === "weekly" ? "Mingguan" : "Bulanan"}
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {stats.summaryNote}
              </p>
            </div>
          </div>
        </motion.section>

        {/* RIGHT (5 cols): RECENT PATIENT SESSIONS + AI DOCTOR CARD */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <motion.section
            variants={fadeSlideUp}
            initial="initial"
            animate="animate"
            transition={{ duration: 0.32, delay: 0.12 }}
            className="flex-1 rounded-3xl bg-white border border-border p-6 shadow-[0_10px_30px_rgba(20,20,19,0.06)] flex flex-col justify-between gap-4"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-[#141413]">
                  Sesi Pasien Terbaru
                </h2>
                <Link
                  href="/dashboard/dokter/konsultasi"
                  className="text-xs font-extrabold text-muted-foreground hover:text-[#141413] inline-flex items-center gap-1"
                >
                  Buka Semua
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {rooms.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-[#F6F6F3]/60 p-6 text-center">
                  <p className="text-xs font-bold text-[#141413]">
                    Belum ada sesi pasien aktif
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {rooms.slice(0, 4).map((room) => {
                    const online = isUserOnline(room.patientId);
                    return (
                      <Link
                        key={room.roomId}
                        href="/dashboard/dokter/konsultasi"
                        className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 hover:bg-[#F6F6F3]/70 -mx-2 px-2 rounded-xl transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="relative shrink-0">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFE766] text-xs font-extrabold text-[#141413]">
                              {getInitials(room.patientName)}
                            </span>
                            {online && (
                              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#22C55E] ring-2 ring-white" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-extrabold text-[#141413] truncate">
                              {room.patientName}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {online ? "Online" : "Sesi aktif"}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            <Link
              href="/dashboard/dokter/konsultasi"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#FFE766] border border-[#F0D75A] hover:bg-[#F5D63D] text-xs font-extrabold text-[#141413] transition-colors"
            >
              <MessageCircle className="h-4 w-4" strokeWidth={2.3} />
              Masuk ke Ruang Konsultasi
            </Link>
          </motion.section>

          {/* AI Doctor Promo Card */}
          <motion.section
            variants={fadeSlideUp}
            initial="initial"
            animate="animate"
            transition={{ duration: 0.32, delay: 0.16 }}
            className="rounded-3xl bg-[#141413] text-white p-5 shadow-[0_10px_30px_rgba(20,20,19,0.14)] flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFE766] text-[#141413]">
                <Sparkles className="h-5 w-5" strokeWidth={2.3} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-white truncate">
                  Asisten AI Dokter
                </p>
                <p className="text-xs text-white/70 truncate">
                  Ringkasan klinis & referensi gizi (Segera hadir)
                </p>
              </div>
            </div>
            <Link
              href="/dashboard/dokter/ai"
              className="shrink-0 rounded-xl bg-white/10 hover:bg-[#FFE766] hover:text-[#141413] px-3.5 py-2 text-xs font-extrabold text-white transition-colors"
            >
              Lihat
            </Link>
          </motion.section>
        </div>
      </div>
    </div>
  );
}
