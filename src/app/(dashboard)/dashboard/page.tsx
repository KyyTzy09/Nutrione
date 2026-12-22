"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useStore } from "@tanstack/react-store";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import {
  Plus,
  Flame,
  Sparkles,
  Activity,
  Users,
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { userStore } from "@/common/lib/store";
import { useGetUserMeals, useUserMealsToday } from "@/hooks/useUserMeal";
import { useGetUserAIChat } from "@/hooks/useAIchat";
import { useGetFamily } from "@/hooks/useFamily";
import { useAuthStrava } from "@/hooks/useStrava";
import { aiInsightService } from "@/services/AiInsightService";
import { stravaService } from "@/services/StravaService";
import { useRealtimeEvent } from "@/providers/RealtimeProvider";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  ScanIllustration,
  AssistantIllustration,
  ConsultIllustration,
} from "@/components/dashboard/QuickActionIllustrations";

type StravaActivity = {
  id?: number | string;
  name?: string;
  type?: string;
  distance?: number;
  moving_time?: number;
  elapsed_time?: number;
  calories?: number;
  kilojoules?: number;
  start_date?: string;
  start_date_local?: string;
};

const fadeSlideUp = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
};

const DAY_LABELS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

function buildWeekDays(offsetWeeks: number) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(today);
  start.setDate(today.getDate() - 3 + offsetWeeks * 7);

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return {
      key: d.toISOString().slice(0, 10),
      label: DAY_LABELS[d.getDay()],
      dateNum: d.getDate(),
      isToday: d.getTime() === today.getTime(),
      date: d,
    };
  });
}

function estimateActivityCalories(act: StravaActivity): number {
  if (typeof act.calories === "number" && act.calories > 0) {
    return Math.round(act.calories);
  }
  if (typeof act.kilojoules === "number" && act.kilojoules > 0) {
    return Math.round(act.kilojoules * 0.239);
  }
  const minutes = (act.moving_time ?? act.elapsed_time ?? 0) / 60;
  return Math.round(minutes * 7);
}

export default function DashboardPage() {
  const user = useStore(userStore);
  const queryClient = useQueryClient();
  const { connectStrava } = useAuthStrava();

  const [showLoginAlert, setShowLoginAlert] = useState(false);
  const [weekOffset, setWeekOffset] = useState(0);

  const weekDays = useMemo(() => buildWeekDays(weekOffset), [weekOffset]);
  const [selectedDayKey, setSelectedDayKey] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  useEffect(() => {
    const flag = sessionStorage.getItem("showLoginAlert");
    if (flag === "true") {
      setShowLoginAlert(true);
    }
  }, []);

  const handleCloseAlert = () => {
    setShowLoginAlert(false);
    sessionStorage.removeItem("showLoginAlert");
  };

  // Real data queries
  const { data: todayMeals = [], isLoading: loadingToday } = useUserMealsToday();
  const { data: allMealsPage } = useGetUserMeals(1, 50);
  const { data: aiChatData } = useGetUserAIChat();
  const { data: familyResp } = useGetFamily();

  const { data: insightResp, isLoading: loadingInsight } = useQuery({
    queryKey: ["ai-insight-latest"],
    queryFn: () => aiInsightService.getAiInsight(),
    retry: false,
  });

  const { data: stravaResp, isError: stravaError } = useQuery({
    queryKey: ["strava-activities-dashboard"],
    queryFn: () => stravaService.getStravaActivities(),
    retry: false,
    refetchOnMount: "always",
  });

  // Real-time WebSocket updates
  const handleInsightUpdated = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["ai-insight-latest"] });
  }, [queryClient]);

  const handleStravaConnected = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["strava-activities-dashboard"] });
    queryClient.invalidateQueries({ queryKey: ["strava-profile"] });
    queryClient.invalidateQueries({ queryKey: ["strava-activities"] });
  }, [queryClient]);

  useRealtimeEvent("insight:updated", handleInsightUpdated);
  useRealtimeEvent("strava:connected", handleStravaConnected);

  // Today's totals
  const todayTotals = useMemo(() => {
    return todayMeals.reduce(
      (acc, meal) => ({
        calories: acc.calories + Number(meal.Calories ?? 0),
        protein: acc.protein + Number(meal.Protein ?? 0),
        carbs: acc.carbs + Number(meal.Carbs ?? 0),
        fat: acc.fat + Number(meal.Fat ?? 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }, [todayMeals]);

  // Last 7 days summary computed from real user meals
  const weeklySummary = useMemo(() => {
    const items = allMealsPage?.data ?? [];
    const now = new Date();
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(now.getDate() - 7);

    const byDay = new Map<string, number>();
    let totalCalories = 0;

    for (const meal of items) {
      if (!meal.created_at) continue;
      const d = new Date(meal.created_at);
      if (d < sevenDaysAgo) continue;
      const key = d.toISOString().slice(0, 10);
      const kcal = Number(meal.Calories ?? 0);
      totalCalories += kcal;
      byDay.set(key, (byDay.get(key) ?? 0) + kcal);
    }

    const activeDays = byDay.size;
    const avgCalories = activeDays > 0 ? Math.round(totalCalories / activeDays) : 0;
    return { activeDays, avgCalories, totalCalories: Math.round(totalCalories) };
  }, [allMealsPage]);

  // Parse Strava activities safely (supports array or wrapped data object)
  const stravaActivities: StravaActivity[] = useMemo(() => {
    if (!stravaResp || stravaError) return [];
    const raw = stravaResp as unknown as { data?: unknown };
    if (Array.isArray(raw)) return raw as StravaActivity[];
    if (Array.isArray(raw?.data)) return raw.data as StravaActivity[];
    return [];
  }, [stravaResp, stravaError]);

  // Peak calorie burn day from Strava activities
  const topBurnDay = useMemo(() => {
    if (stravaActivities.length === 0) return null;
    const totals = new Map<string, { kcal: number; name: string; count: number }>();

    for (const act of stravaActivities) {
      const dateStr = (act.start_date_local || act.start_date || "").slice(0, 10);
      if (!dateStr) continue;
      const kcal = estimateActivityCalories(act);
      const prev = totals.get(dateStr) ?? { kcal: 0, name: act.name || "Aktivitas", count: 0 };
      totals.set(dateStr, {
        kcal: prev.kcal + kcal,
        name: prev.kcal >= kcal ? prev.name : act.name || prev.name,
        count: prev.count + 1,
      });
    }

    let best: { date: string; kcal: number; name: string; count: number } | null = null;
    for (const [date, info] of totals.entries()) {
      if (!best || info.kcal > best.kcal) {
        best = { date, ...info };
      }
    }
    return best;
  }, [stravaActivities]);

  const firstName = (user?.name || "Kamu").split(" ")[0];
  const monthLabel = weekDays[3].date.toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });

  const aiChatPath = aiChatData?.data?.ID
    ? `/dashboard/healtassistent?chatId=${aiChatData.data.ID}`
    : "/dashboard/healtassistent/add";

  const quickActions = [
    {
      title: "Scan Makanan",
      subtitle: "Foto & cek kalori",
      href: "/dashboard/scanmakanan",
      Illustration: ScanIllustration,
    },
    {
      title: "Asisten Gree",
      subtitle: "Tanya gizi dengan AI",
      href: aiChatPath,
      Illustration: AssistantIllustration,
    },
    {
      title: "Konsultasi",
      subtitle: "Chat langsung dokter",
      href: "/dashboard/konsultasi",
      Illustration: ConsultIllustration,
    },
  ];

  const insight = insightResp?.data;
  const family = familyResp?.data;

  return (
    <>
      <AlertDialog open={showLoginAlert} onOpenChange={handleCloseAlert}>
        <AlertDialogContent className="rounded-3xl border border-border bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-extrabold text-foreground">
              Catatan Penggunaan Medis
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-muted-foreground leading-relaxed">
              NutriOne adalah pendamping edukasi nutrisi dan gaya hidup, bukan
              pengganti diagnosis dokter. Untuk keluhan medis serius, gunakan
              fitur Konsultasi atau hubungi tenaga kesehatan profesional.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              onClick={handleCloseAlert}
              className="rounded-xl bg-[#FFE766] text-[#141413] font-bold hover:bg-[#F5D63D]"
            >
              Mengerti
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="space-y-7">
        {/* ===== ROW 1: HERO GREETING + QUICK ACTION CARDS ===== */}
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-center pt-4">
          {/* Left Greeting */}
          <motion.div
            variants={fadeSlideUp}
            initial="initial"
            animate="animate"
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="xl:col-span-5 space-y-3"
          >
            <h1 className="text-4xl sm:text-[46px] font-extrabold tracking-[-0.03em] leading-[1.08] text-[#141413]">
              Halo, {firstName}!
              <br />
              Rencana sehatmu
              <br />
              hari ini?
            </h1>
            <p className="text-sm sm:text-[15px] text-muted-foreground max-w-md leading-relaxed">
              Pantau asupan gizi, aktivitas olahraga, dan rekomendasi harianmu
              dalam satu ringkasan yang utuh.
            </p>
          </motion.div>

          {/* Right Quick Action Strip */}
          <div className="xl:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {/* Solid Neutral + Button Card */}
            <motion.div
              variants={fadeSlideUp}
              initial="initial"
              animate="animate"
              transition={{ duration: 0.35, delay: 0.05, ease: "easeOut" }}
              whileHover={{ y: -3 }}
              className="min-w-0"
            >
              <Link
                href="/dashboard/riwayatharian"
                aria-label="Catat makanan baru"
                className="group flex h-full min-h-[164px] sm:min-h-[180px] flex-col items-center justify-center gap-2.5 overflow-hidden rounded-3xl border-2 border-dashed border-[#D6D2C8] dark:border-[#42424E] bg-[#ECECE8]/70 dark:bg-[#2A2A32] hover:border-[#141413]/40 dark:hover:border-[#FFE766]/60 hover:bg-[#E2E2DC] dark:hover:bg-[#32323C] transition-all p-4"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFE766] text-[#141413] shadow-sm transition-transform duration-200 group-hover:scale-110 group-hover:rotate-90">
                  <Plus className="h-5 w-5" strokeWidth={2.5} />
                </span>
                <span className="text-xs font-extrabold text-[#141413] text-center">
                  Catat Makan
                </span>
              </Link>
            </motion.div>

            {/* 3 Illustrated Solid Action Cards */}
            {quickActions.map((action, idx) => {
              const Illustration = action.Illustration;
              return (
                <motion.div
                  key={action.title}
                  variants={fadeSlideUp}
                  initial="initial"
                  animate="animate"
                  transition={{
                    duration: 0.35,
                    delay: 0.1 + idx * 0.06,
                    ease: "easeOut",
                  }}
                  whileHover={{ y: -3 }}
                  className="min-w-0"
                >
                  <Link
                    href={action.href}
                    className="group flex h-full min-h-[164px] sm:min-h-[180px] flex-col justify-between overflow-hidden rounded-3xl bg-white p-4 border border-border/80 shadow-[0_6px_24px_rgba(20,20,19,0.04)] hover:border-[#141413]/25 dark:hover:border-[#FFE766]/50 transition-colors"
                  >
                    <div className="flex items-center justify-center px-1 pt-0.5 transition-transform duration-200 group-hover:scale-[1.03]">
                      <Illustration />
                    </div>
                    <div className="mt-2.5 space-y-0.5 min-w-0">
                      <h2 className="text-sm font-extrabold text-[#141413] tracking-tight truncate">
                        {action.title}
                      </h2>
                      <p className="text-[11px] text-muted-foreground leading-snug line-clamp-1">
                        {action.subtitle}
                      </p>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* ===== ROW 2: 3-COLUMN BENTO DASHBOARD ===== */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* COL 1: AI INSIGHT & PUNCAK BAKAR KALORI */}
          <motion.div
            variants={fadeSlideUp}
            initial="initial"
            animate="animate"
            transition={{ duration: 0.38, delay: 0.14, ease: "easeOut" }}
            className="rounded-3xl bg-white border border-border/80 p-6 shadow-[0_6px_24px_rgba(20,20,19,0.04)] flex flex-col gap-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#141413]">
                Sorotan Kesehatan
              </h2>
              <Sparkles className="h-4 w-4 text-[#141413]" strokeWidth={2.2} />
            </div>

            {/* AI Insight Block — Solid Yellow Accent Strip */}
            <div className="rounded-2xl bg-[#F6F6F3] p-4 border-l-4 border-[#FFE766] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#141413]">
                  Insight AI Personal
                </span>
                {typeof insight?.health_score === "number" && (
                  <span className="text-sm font-extrabold text-[#141413] tabular-nums">
                    {insight.health_score}/100
                  </span>
                )}
              </div>

              {loadingInsight ? (
                <p className="text-sm text-muted-foreground">
                  Memuat analisis harian...
                </p>
              ) : insight?.personal_ai_insight ? (
                <>
                  <p className="text-sm text-[#2A2A28] leading-relaxed">
                    {insight.personal_ai_insight}
                  </p>
                  {insight.ai_important_notice && (
                    <p className="text-xs font-semibold text-muted-foreground pt-1">
                      Fokus 7 hari: {insight.ai_important_notice}
                    </p>
                  )}
                </>
              ) : (
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Lengkapi kuesioner atau pindai makanan pertamamu agar skor dan
                  saran kesehatan personal muncul di sini.
                </p>
              )}
            </div>

            {/* Peak Calorie Burn Day */}
            <div className="rounded-2xl bg-[#141413] text-white p-4 space-y-2 mt-auto">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#FFE766]">
                  Hari Bakar Kalori Tertinggi
                </span>
                <Flame className="h-4 w-4 text-[#FFE766]" strokeWidth={2.2} />
              </div>

              {topBurnDay ? (
                <>
                  <p className="text-2xl font-extrabold tabular-nums">
                    {topBurnDay.kcal} kkal
                  </p>
                  <p className="text-xs text-white/75">
                    {new Date(topBurnDay.date).toLocaleDateString("id-ID", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                    })}{" "}
                    — {topBurnDay.name}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold text-white">
                    Belum ada data olahraga
                  </p>
                  <button
                    type="button"
                    onClick={connectStrava}
                    className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-[#FFE766] hover:underline cursor-pointer"
                  >
                    Hubungkan Strava
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          </motion.div>

          {/* COL 2: ASUPAN HARI INI & RINGKASAN 7 HARI */}
          <motion.div
            variants={fadeSlideUp}
            initial="initial"
            animate="animate"
            transition={{ duration: 0.38, delay: 0.2, ease: "easeOut" }}
            className="rounded-3xl bg-white border border-border/80 p-6 shadow-[0_6px_24px_rgba(20,20,19,0.04)] flex flex-col gap-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#141413]">
                Nutrisi & Minggu Lalu
              </h2>
              <Link
                href="/dashboard/riwayatharian"
                className="text-xs font-bold text-muted-foreground hover:text-[#141413] transition-colors"
              >
                Detail
              </Link>
            </div>

            {/* Today's Totals */}
            <div className="rounded-2xl border border-border p-4 space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-bold text-[#141413]">
                  Hari Ini
                </span>
                <span className="text-2xl font-extrabold text-[#141413] tabular-nums">
                  {Math.round(todayTotals.calories)}{" "}
                  <span className="text-xs font-semibold text-muted-foreground">
                    kkal
                  </span>
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border/70">
                <div>
                  <p className="text-xs text-muted-foreground">Protein</p>
                  <p className="text-sm font-extrabold text-[#141413] tabular-nums">
                    {Math.round(todayTotals.protein)} g
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Karbo</p>
                  <p className="text-sm font-extrabold text-[#141413] tabular-nums">
                    {Math.round(todayTotals.carbs)} g
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Lemak</p>
                  <p className="text-sm font-extrabold text-[#141413] tabular-nums">
                    {Math.round(todayTotals.fat)} g
                  </p>
                </div>
              </div>
            </div>

            {/* Last 7 Days Summary */}
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Ringkasan 7 Hari Terakhir
              </p>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#F6F6F3] p-3.5">
                  <p className="text-xs text-muted-foreground">
                    Rata-rata Harian
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-[#141413] tabular-nums">
                    {weeklySummary.avgCalories} kkal
                  </p>
                </div>
                <div className="rounded-2xl bg-[#F6F6F3] p-3.5">
                  <p className="text-xs text-muted-foreground">
                    Hari Tercatat
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-[#141413] tabular-nums">
                    {weeklySummary.activeDays} / 7 hari
                  </p>
                </div>
              </div>

              {loadingToday ? (
                <p className="text-xs text-muted-foreground">
                  Memuat riwayat makan hari ini...
                </p>
              ) : todayMeals.length > 0 ? (
                <div className="divide-y divide-border/60 rounded-2xl border border-border/80 px-3.5">
                  {todayMeals.slice(0, 2).map((meal) => (
                    <div
                      key={meal.id}
                      className="flex items-center justify-between py-2.5 text-sm"
                    >
                      <span className="font-semibold text-[#141413] truncate pr-3">
                        {meal.food_names}
                      </span>
                      <span className="shrink-0 font-bold text-muted-foreground tabular-nums">
                        {Math.round(Number(meal.Calories ?? 0))} kkal
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Belum ada catatan makanan hari ini.
                </p>
              )}
            </div>

            {/* Bottom Solid Action Bar (matching reference screenshot) */}
            <Link
              href="/dashboard/riwayatharian"
              className="mt-auto flex h-12 w-full items-center justify-center gap-2.5 rounded-2xl bg-[#ECECE8] hover:bg-[#E2E2DC] text-sm font-bold text-[#141413] transition-colors"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#FFE766] text-[#141413]">
                <Plus className="h-4 w-4" strokeWidth={2.5} />
              </span>
              Tambah Catatan Makan
            </Link>
          </motion.div>

          {/* COL 3: KALENDER MINGGUAN, STRAVA & KELUARGA */}
          <motion.div
            variants={fadeSlideUp}
            initial="initial"
            animate="animate"
            transition={{ duration: 0.38, delay: 0.26, ease: "easeOut" }}
            className="rounded-3xl bg-white border border-border/80 p-6 shadow-[0_6px_24px_rgba(20,20,19,0.04)] flex flex-col gap-5"
          >
            {/* Week Header */}
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#141413] capitalize">
                {monthLabel}
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setWeekOffset((w) => w - 1)}
                  aria-label="Minggu sebelumnya"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6F6F3] hover:bg-[#ECECE8] text-[#141413] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setWeekOffset((w) => w + 1)}
                  aria-label="Minggu berikutnya"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6F6F3] hover:bg-[#ECECE8] text-[#141413] transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* 7-Day Horizontal Strip with Solid Yellow Active Circle */}
            <div className="grid grid-cols-7 gap-1 text-center">
              {weekDays.map((day) => {
                const isSelected = day.key === selectedDayKey;
                return (
                  <button
                    key={day.key}
                    type="button"
                    onClick={() => setSelectedDayKey(day.key)}
                    className="flex flex-col items-center gap-1.5 py-1 cursor-pointer"
                  >
                    <span className="text-xs font-medium text-muted-foreground">
                      {day.label}
                    </span>
                    <span className="relative flex h-9 w-9 items-center justify-center text-sm font-extrabold tabular-nums text-[#141413]">
                      {isSelected && (
                        <motion.span
                          layoutId="calendar-active-day"
                          transition={{
                            type: "spring",
                            stiffness: 420,
                            damping: 30,
                          }}
                          className="absolute inset-0 rounded-full bg-[#FFE766]"
                        />
                      )}
                      <span className="relative z-10">{day.dateNum}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Strava Activities Section */}
            <div className="space-y-3 border-t border-border/70 pt-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#141413]">
                  Integrasi Strava
                </span>
                <Activity className="h-4 w-4 text-[#141413]" strokeWidth={2.2} />
              </div>

              {stravaActivities.length > 0 ? (
                <div className="space-y-2.5">
                  {stravaActivities.slice(0, 2).map((act, idx) => (
                    <div
                      key={act.id ?? idx}
                      className="flex items-center justify-between gap-3 rounded-2xl bg-[#F6F6F3] p-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#141413] truncate">
                          {act.name || "Aktivitas Olahraga"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {act.type || "Workout"} ·{" "}
                          {Math.round(
                            (act.moving_time ?? act.elapsed_time ?? 0) / 60
                          )}{" "}
                          menit
                        </p>
                      </div>
                      <span className="shrink-0 text-xs font-extrabold text-[#141413] tabular-nums">
                        {estimateActivityCalories(act)} kkal
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#F6F6F3] p-3.5">
                  <div>
                    <p className="text-sm font-bold text-[#141413]">
                      Strava belum terhubung
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Tarik aktivitas olahragamu otomatis
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={connectStrava}
                    className="shrink-0 rounded-xl bg-[#FFE766] px-3 py-2 text-xs font-bold text-[#141413] hover:bg-[#F5D63D] transition-colors cursor-pointer"
                  >
                    Sambungkan
                  </button>
                </div>
              )}
            </div>

            {/* Family Monitoring Summary Row */}
            <Link
              href="/dashboard/parentalmode"
              className="mt-auto flex items-center justify-between gap-3 rounded-2xl border border-border p-3.5 hover:border-[#141413]/30 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFE766] text-[#141413]">
                  <Users className="h-5 w-5" strokeWidth={2.2} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#141413] truncate">
                    {family ? family.name : "Mode Keluarga"}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {family
                      ? `${family.members?.length ?? 0} anggota terdaftar`
                      : "Pantau asupan gizi anggota keluarga"}
                  </p>
                </div>
              </div>
              <CalendarDays className="h-4 w-4 shrink-0 text-muted-foreground" />
            </Link>
          </motion.div>
        </section>
      </div>
    </>
  );
}
