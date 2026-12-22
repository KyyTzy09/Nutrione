"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import toast from "react-hot-toast";
import {
  Activity,
  Flame,
  Timer,
  Route,
  HeartPulse,
  Zap,
  RefreshCw,
  Link2,
  ChevronRight,
  ChevronDown,
  Check,
  Filter,
  Footprints,
  Bike,
  Dumbbell,
  ArrowLeftRight,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  X,
} from "lucide-react";

import { stravaService } from "@/services/StravaService";
import { useAuthStrava } from "@/hooks/useStrava";
import { NutriOneLogo } from "@/components/ui/NutriOneLogo";
import { useRealtimeEvent } from "@/providers/RealtimeProvider";

type StravaProfile = {
  id?: number;
  firstname?: string;
  lastname?: string;
  username?: string | null;
  profile?: string;
  profile_medium?: string;
  state?: string;
  country?: string;
};

type StravaActivity = {
  id: number | string;
  name: string;
  calories?: number | null;
  distance: number;
  moving_time: number;
  elapsed_time: number;
  type?: string | null;
  sport_type?: string | null;
  average_heartrate?: number | null;
  max_heartrate?: number | null;
  kilojoules?: number | null;
  visibility?: string;
  total_photo_count?: number;
  photo_url?: string;
  start_date: string;
};

type SportFilter = "ALL" | "Run" | "Ride" | "Walk" | "Workout";

function StravaLogo({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066l-2.084 4.116z" />
      <path
        opacity="0.7"
        d="M11.166 13.828L7.99 7.565l-3.175 6.263H1.5L7.99 1l6.49 12.828h-3.314z"
      />
    </svg>
  );
}

function estimateCalories(act: StravaActivity): number {
  if (typeof act.calories === "number" && act.calories > 0) {
    return Math.round(act.calories);
  }
  if (typeof act.kilojoules === "number" && act.kilojoules > 0) {
    return Math.round(act.kilojoules * 0.239);
  }
  const mins = (act.moving_time || act.elapsed_time || 0) / 60;
  return Math.round(mins * 7);
}

function formatDuration(seconds: number): string {
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} mnt`;
  const h = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${h}j ${rem}m` : `${h} jam`;
}

function formatDistanceKm(meters: number): string {
  if (!meters || meters <= 0) return "—";
  return `${(meters / 1000).toFixed(2)} km`;
}

function getSportIcon(type?: string | null) {
  const t = (type || "").toLowerCase();
  if (t.includes("ride") || t.includes("bike") || t.includes("cycl")) {
    return Bike;
  }
  if (t.includes("run") || t.includes("walk") || t.includes("hike")) {
    return Footprints;
  }
  if (t.includes("weight") || t.includes("workout") || t.includes("crossfit")) {
    return Dumbbell;
  }
  return Activity;
}

function normalizeSportCategory(
  type?: string | null
): Exclude<SportFilter, "ALL"> {
  const t = (type || "").toLowerCase();
  if (t.includes("run")) return "Run";
  if (t.includes("ride") || t.includes("cycl")) return "Ride";
  if (t.includes("walk") || t.includes("hike")) return "Walk";
  return "Workout";
}

const SPORT_META: Record<
  Exclude<SportFilter, "ALL">,
  { label: string; color: string }
> = {
  Run: { label: "Lari", color: "#FFE766" },
  Ride: { label: "Bersepeda", color: "#141413" },
  Walk: { label: "Jalan", color: "#FC4C02" },
  Workout: { label: "Workout", color: "#2563EB" },
};

const SPORT_FILTERS: { key: SportFilter; label: string }[] = [
  { key: "ALL", label: "Semua" },
  { key: "Run", label: "Lari" },
  { key: "Ride", label: "Bersepeda" },
  { key: "Walk", label: "Jalan" },
  { key: "Workout", label: "Workout" },
];

const fadeSlideUp = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
};

function extractApiErrorMessage(err: unknown): string {
  if (!err) return "";
  const axiosErr = err as {
    response?: { data?: { message?: string; error?: string } };
    message?: string;
  };
  return (
    axiosErr?.response?.data?.message ||
    axiosErr?.response?.data?.error ||
    axiosErr?.message ||
    ""
  );
}

function formatOAuthError(code: string, rawMsg?: string | null): string {
  switch (code) {
    case "access_denied":
      return "Izin koneksi ke akun Strava dibatalkan. Klik tombol di bawah jika ingin mencoba lagi.";
    case "not_configured":
      return "Layanan integrasi Strava sedang tidak tersedia sementara. Silakan coba lagi nanti.";
    case "missing_user":
      return "Sesi login kamu tidak ditemukan. Silakan masuk kembali terlebih dahulu.";
    case "invalid_callback":
      return "Proses koneksi Strava terputus. Silakan coba hubungkan ulang.";
    case "oauth_failed":
      return rawMsg || "Gagal menghubungkan akun Strava. Silakan coba lagi beberapa saat.";
    default:
      return "Terjadi kendala saat menghubungkan akun Strava. Silakan coba lagi.";
  }
}

function StravaPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { connectStrava } = useAuthStrava();
  const [sportFilter, setSportFilter] = useState<SportFilter>("ALL");
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedActivity, setSelectedActivity] =
    useState<StravaActivity | null>(null);
  const [oauthErrorBanner, setOauthErrorBanner] = useState<string | null>(null);

  const filterRef = useRef<HTMLDivElement>(null);
  const handledRedirectRef = useRef(false);

  const invalidateStravaQueries = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["strava-profile"] });
    queryClient.invalidateQueries({ queryKey: ["strava-activities"] });
    queryClient.invalidateQueries({ queryKey: ["strava-activities-dashboard"] });
  }, [queryClient]);

  // Handle OAuth callback redirect (?connected=true or ?strava_error=...)
  useEffect(() => {
    if (handledRedirectRef.current) return;

    const connected = searchParams.get("connected");
    const stravaErr = searchParams.get("strava_error");
    const stravaMsg = searchParams.get("strava_msg");

    if (connected === "true") {
      handledRedirectRef.current = true;
      setOauthErrorBanner(null);
      invalidateStravaQueries();
      toast.success("Akun Strava berhasil terhubung!", {
        id: "strava-connected",
      });
      router.replace("/dashboard/strava");
      return;
    }

    if (stravaErr) {
      handledRedirectRef.current = true;
      const friendly = formatOAuthError(stravaErr, stravaMsg);
      setOauthErrorBanner(friendly);
      toast.error(friendly, { id: "strava-oauth-error" });
      router.replace("/dashboard/strava");
    }
  }, [searchParams, invalidateStravaQueries, router]);

  // Real-time refresh when backend emits strava:connected over WebSocket
  useRealtimeEvent("strava:connected", invalidateStravaQueries);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setFilterOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const {
    data: profileResp,
    isLoading: loadingProfile,
    isError: profileError,
    error: profileErrorObj,
  } = useQuery({
    queryKey: ["strava-profile"],
    queryFn: () => stravaService.getStravaProfile(),
    retry: false,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    staleTime: 30_000,
  });

  const {
    data: activitiesResp,
    isLoading: loadingActivities,
    isError: activitiesError,
    error: activitiesErrorObj,
  } = useQuery({
    queryKey: ["strava-activities"],
    queryFn: () => stravaService.getStravaActivities(),
    retry: false,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    refetchInterval: 5 * 60 * 1000,
    staleTime: 30_000,
  });

  const apiErrorText = useMemo(() => {
    const raw =
      extractApiErrorMessage(profileErrorObj) ||
      extractApiErrorMessage(activitiesErrorObj);
    if (!raw) return null;
    const lower = raw.toLowerCase();
    if (lower.includes("not yet integrated")) return null;
    if (lower.includes("inactive") || lower.includes("not_configured")) {
      return "Layanan sinkronisasi Strava sedang tidak tersedia sementara. Silakan coba lagi nanti.";
    }
    if (lower.includes("rate_limit") || lower.includes("rate limit")) {
      return "Sinkronisasi Strava sedang sibuk. Silakan coba beberapa menit lagi.";
    }
    if (lower.includes("unauthorized")) {
      return "Sesi koneksi Strava kamu sudah berakhir. Silakan hubungkan ulang akun Strava.";
    }
    return "Tidak dapat memuat data dari Strava saat ini. Silakan coba lagi beberapa saat.";
  }, [profileErrorObj, activitiesErrorObj]);

  const activeProfile: StravaProfile | null = useMemo(() => {
    if (!profileResp || profileError) return null;
    const raw = profileResp as unknown as {
      data?: StravaProfile;
    } & StravaProfile;
    const p = raw.data ?? raw;
    if (!p || (!p.id && !p.firstname && !p.username)) return null;
    return p;
  }, [profileResp, profileError]);

  const activeActivities: StravaActivity[] = useMemo(() => {
    if (!activitiesResp || activitiesError) return [];
    const raw = activitiesResp as unknown as { data?: unknown };
    if (Array.isArray(raw)) return raw as StravaActivity[];
    if (Array.isArray(raw?.data)) return raw.data as StravaActivity[];
    return [];
  }, [activitiesResp, activitiesError]);

  const isConnected =
    Boolean(activeProfile) ||
    (!activitiesError && Boolean(activitiesResp));

  const filteredActivities = useMemo(() => {
    if (sportFilter === "ALL") return activeActivities;
    return activeActivities.filter(
      (a) => normalizeSportCategory(a.sport_type || a.type) === sportFilter
    );
  }, [activeActivities, sportFilter]);

  const summary = useMemo(() => {
    const totalCalories = activeActivities.reduce(
      (s, a) => s + estimateCalories(a),
      0
    );
    const totalSeconds = activeActivities.reduce(
      (s, a) => s + (a.moving_time || a.elapsed_time || 0),
      0
    );
    const totalMeters = activeActivities.reduce(
      (s, a) => s + (a.distance || 0),
      0
    );
    return {
      totalCalories,
      totalSeconds,
      totalKm: (totalMeters / 1000).toFixed(1),
    };
  }, [activeActivities]);

  // Donut / Round Chart slices grouped by sport category
  const donutSegments = useMemo(() => {
    const totals: Record<
      Exclude<SportFilter, "ALL">,
      { kcal: number; count: number }
    > = {
      Run: { kcal: 0, count: 0 },
      Ride: { kcal: 0, count: 0 },
      Walk: { kcal: 0, count: 0 },
      Workout: { kcal: 0, count: 0 },
    };

    for (const act of activeActivities) {
      const cat = normalizeSportCategory(act.sport_type || act.type);
      totals[cat].kcal += estimateCalories(act);
      totals[cat].count += 1;
    }

    const grandTotal = Object.values(totals).reduce((s, v) => s + v.kcal, 0);
    const radius = 64;
    const circumference = 2 * Math.PI * radius;

    let offsetAcc = 0;
    return (Object.keys(totals) as Exclude<SportFilter, "ALL">[])
      .filter((key) => totals[key].kcal > 0)
      .map((key) => {
        const share = grandTotal > 0 ? totals[key].kcal / grandTotal : 0;
        const length = share * circumference;
        const seg = {
          key,
          label: SPORT_META[key].label,
          color: SPORT_META[key].color,
          kcal: totals[key].kcal,
          count: totals[key].count,
          percent: Math.round(share * 100),
          dashArray: `${Math.max(length - 3, 2)} ${circumference}`,
          dashOffset: -offsetAcc,
        };
        offsetAcc += length;
        return seg;
      });
  }, [activeActivities]);

  const athleteName = activeProfile
    ? `${activeProfile.firstname || ""} ${activeProfile.lastname || ""}`.trim() ||
      activeProfile.username ||
      "Atlet Strava"
    : "Belum Terhubung";

  const athleteInitials = athleteName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  const SelectedSportIcon = selectedActivity
    ? getSportIcon(selectedActivity.sport_type || selectedActivity.type)
    : Activity;

  return (
    <>
      <div className="space-y-6 pt-3">
        {/* HEADER */}
        <motion.div
          variants={fadeSlideUp}
          initial="initial"
          animate="animate"
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
        >
          <div className="space-y-1">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141413]">
              Aktivitas Strava
            </h1>
            <p className="text-sm sm:text-[15px] text-muted-foreground max-w-2xl leading-relaxed">
              Pantau pembakaran kalori, distribusi jenis olahraga, dan riwayat
              latihanmu dari Strava.
            </p>
          </div>
        </motion.div>

        {/* OAUTH ERROR BANNER */}
        {oauthErrorBanner && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-[#B91C1C]/25 bg-[#FEF2F2] px-4 py-3.5 flex items-start justify-between gap-3"
          >
            <div className="flex items-start gap-3 min-w-0">
              <AlertTriangle className="h-5 w-5 text-[#B91C1C] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-[#B91C1C]">
                  Gagal Menghubungkan Strava
                </p>
                <p className="text-xs text-[#7F1D1D] mt-0.5 leading-relaxed">
                  {oauthErrorBanner}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOauthErrorBanner(null)}
              aria-label="Tutup pesan error"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#7F1D1D] hover:bg-[#FEE2E2] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}

        {/* LOADING */}
        {loadingProfile || loadingActivities ? (
          <div className="space-y-6">
            <div className="h-28 rounded-3xl bg-white border border-border animate-pulse" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 h-72 rounded-3xl bg-white border border-border animate-pulse" />
              <div className="lg:col-span-7 h-72 rounded-3xl bg-white border border-border animate-pulse" />
            </div>
          </div>
        ) : !isConnected && apiErrorText ? (
          /* ===== STRAVA API ERROR STATE (Connected, but Strava API returned error) ===== */
          <motion.section
            variants={fadeSlideUp}
            initial="initial"
            animate="animate"
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="rounded-3xl bg-white border border-[#B91C1C]/25 p-6 sm:p-10 shadow-[0_10px_30px_rgba(20,20,19,0.06)] max-w-2xl mx-auto mt-4 text-center space-y-6"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FEF2F2] border border-[#B91C1C]/20 text-[#B91C1C]">
              <AlertTriangle className="h-7 w-7" strokeWidth={2.2} />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-extrabold text-[#141413] tracking-tight">
                Gagal Memuat Data Strava
              </h2>
              <p className="text-sm text-muted-foreground max-w-lg mx-auto leading-relaxed">
                {apiErrorText}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={invalidateStravaQueries}
                className="inline-flex h-11 items-center gap-2 rounded-2xl bg-[#141413] hover:bg-[#2A2A28] px-5 text-sm font-extrabold text-white transition-colors cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                Coba Lagi
              </button>
              <button
                type="button"
                onClick={connectStrava}
                className="inline-flex h-11 items-center gap-2 rounded-2xl bg-[#FC4C02] hover:bg-[#E04300] px-5 text-sm font-extrabold text-white transition-colors cursor-pointer"
              >
                <StravaLogo className="h-4 w-4" />
                Hubungkan Ulang Strava
              </button>
            </div>
          </motion.section>
        ) : !isConnected ? (
          /* ===== BRANDED DISCONNECTED STATE (NutriOne × Strava + 3 Concise Benefits) ===== */
          <motion.section
            variants={fadeSlideUp}
            initial="initial"
            animate="animate"
            transition={{ duration: 0.32, ease: "easeOut" }}
            className="rounded-3xl bg-white border border-border p-6 sm:p-10 shadow-[0_10px_30px_rgba(20,20,19,0.06)] max-w-3xl mx-auto mt-4 space-y-8"
          >
            {/* Brand Connection Visual */}
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="flex items-center justify-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white border border-border p-2.5 shadow-sm">
                  <NutriOneLogo className="h-full w-full" />
                </div>

                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F6F6F3] border border-border text-[#141413]">
                  <ArrowLeftRight className="h-4 w-4" strokeWidth={2.3} />
                </span>

                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FC4C02] text-white shadow-sm">
                  <StravaLogo className="h-8 w-8" />
                </div>
              </div>

              <div className="space-y-1.5">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#141413] tracking-tight">
                  Hubungkan NutriOne dengan Strava
                </h2>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  Sambungkan satu kali agar seluruh catatan olahragamu otomatis
                  tercatat di NutriOne.
                </p>
              </div>
            </div>

            {/* 3 Concise Key Benefits */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-[#F6F6F3] border border-border/70 p-4 space-y-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFE766] text-[#141413]">
                  <RefreshCw className="h-4 w-4" strokeWidth={2.3} />
                </span>
                <p className="text-sm font-extrabold text-[#141413]">
                  Sinkron Otomatis
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Lari, gowes, & workout masuk otomatis tanpa input manual.
                </p>
              </div>

              <div className="rounded-2xl bg-[#F6F6F3] border border-border/70 p-4 space-y-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#141413] text-[#FFE766]">
                  <Sparkles className="h-4 w-4" strokeWidth={2.3} />
                </span>
                <p className="text-sm font-extrabold text-[#141413]">
                  Skor AI Akurat
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Kalori terbakar ikut memperhitungkan keseimbangan gizimu.
                </p>
              </div>

              <div className="rounded-2xl bg-[#F6F6F3] border border-border/70 p-4 space-y-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FC4C02] text-white">
                  <TrendingUp className="h-4 w-4" strokeWidth={2.3} />
                </span>
                <p className="text-sm font-extrabold text-[#141413]">
                  Pantau Progres
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Lihat durasi, jarak, dan detak jantung dalam satu layar.
                </p>
              </div>
            </div>

            {/* Single Clean Primary CTA */}
            <div className="flex justify-center">
              <button
                type="button"
                onClick={connectStrava}
                className="inline-flex h-12 items-center gap-2.5 rounded-2xl bg-[#FC4C02] hover:bg-[#E04300] px-7 text-sm font-extrabold text-white shadow-[0_6px_18px_rgba(252,76,2,0.28)] transition-colors cursor-pointer"
              >
                <StravaLogo className="h-4 w-4" />
                Hubungkan Akun Strava
              </button>
            </div>
          </motion.section>
        ) : (
          <>
            {/* ===== TOP FULL-WIDTH ATHLETE & KPI BANNER (Distinct from Mode Keluarga!) ===== */}
            <motion.section
              variants={fadeSlideUp}
              initial="initial"
              animate="animate"
              transition={{ duration: 0.32, delay: 0.04, ease: "easeOut" }}
              className="rounded-3xl bg-[#141413] text-white p-6 shadow-[0_10px_30px_rgba(20,20,19,0.14)] flex flex-col lg:flex-row lg:items-center justify-between gap-6"
            >
              {/* Left: Athlete Profile + Strava Badge */}
              <div className="flex items-center gap-4 min-w-0">
                <div className="relative shrink-0">
                  {activeProfile?.profile_medium || activeProfile?.profile ? (
                      <img
                        src={
                          activeProfile.profile_medium || activeProfile.profile
                        }
                        alt={athleteName}
                        referrerPolicy="no-referrer"
                        className="h-14 w-14 rounded-2xl object-cover border border-white/15"
                      />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFE766] text-base font-extrabold text-[#141413]">
                      {athleteInitials || "ST"}
                    </div>
                  )}
                  <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-lg bg-[#FC4C02] text-white ring-2 ring-[#141413]">
                    <StravaLogo className="h-3.5 w-3.5" />
                  </span>
                </div>

                <div className="min-w-0">
                  <h2 className="text-lg sm:text-xl font-extrabold text-white truncate">
                    {athleteName}
                  </h2>
                  <p className="text-xs text-white/65 truncate">
                    {[activeProfile?.state, activeProfile?.country]
                      .filter(Boolean)
                      .join(", ") || "Akun Strava Terhubung"}{" "}
                    · {activeActivities.length} sesi tercatat
                  </p>
                </div>
              </div>

              {/* Right: 3 Crisp Inline Metrics with Icons */}
              <div className="grid grid-cols-3 gap-4 sm:gap-6 lg:border-l lg:border-white/12 lg:pl-6 shrink-0">
                <div className="flex items-center gap-3">
                  <span className="hidden sm:flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFE766] text-[#141413] shrink-0">
                    <Flame className="h-5 w-5" strokeWidth={2.3} />
                  </span>
                  <div>
                    <p className="text-[11px] text-white/60 font-semibold">
                      Kalori Terbakar
                    </p>
                    <p className="text-lg sm:text-xl font-extrabold text-[#FFE766] tabular-nums">
                      {summary.totalCalories.toLocaleString("id-ID")}
                      <span className="ml-1 text-xs font-semibold text-white/65">
                        kkal
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="hidden sm:flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white shrink-0">
                    <Timer className="h-5 w-5" strokeWidth={2.2} />
                  </span>
                  <div>
                    <p className="text-[11px] text-white/60 font-semibold">
                      Total Durasi
                    </p>
                    <p className="text-lg sm:text-xl font-extrabold text-white tabular-nums">
                      {formatDuration(summary.totalSeconds)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="hidden sm:flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white shrink-0">
                    <Route className="h-5 w-5" strokeWidth={2.2} />
                  </span>
                  <div>
                    <p className="text-[11px] text-white/60 font-semibold">
                      Total Jarak
                    </p>
                    <p className="text-lg sm:text-xl font-extrabold text-white tabular-nums">
                      {summary.totalKm}
                      <span className="ml-1 text-xs font-semibold text-white/65">
                        km
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </motion.section>

            {/* ===== ASYMMETRIC 2-COLUMN BODY: DONUT CHART (5 cols) + ACTIVITY LIST (7 cols) ===== */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* LEFT (5 cols): ROUND / DONUT CHART — Distribusi Kalori per Jenis Olahraga */}
              <motion.section
                variants={fadeSlideUp}
                initial="initial"
                animate="animate"
                transition={{ duration: 0.35, delay: 0.08, ease: "easeOut" }}
                className="lg:col-span-5 rounded-3xl bg-white border border-border p-6 shadow-[0_10px_30px_rgba(20,20,19,0.06)] flex flex-col justify-between gap-6"
              >
                <div>
                  <h2 className="text-lg font-extrabold text-[#141413]">
                    Distribusi Kalori Olahraga
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Proporsi pembakaran kalori berdasarkan kategori aktivitas
                  </p>
                </div>

                {/* SVG Donut Chart */}
                <div className="flex items-center justify-center py-2">
                  <div className="relative h-48 w-48">
                    <svg
                      viewBox="0 0 160 160"
                      className="h-full w-full -rotate-90"
                    >
                      <circle
                        cx="80"
                        cy="80"
                        r="64"
                        fill="none"
                        stroke="#F2F1EC"
                        strokeWidth="18"
                      />
                      {donutSegments.map((seg) => (
                        <circle
                          key={seg.key}
                          cx="80"
                          cy="80"
                          r="64"
                          fill="none"
                          stroke={seg.color}
                          strokeWidth="18"
                          strokeDasharray={seg.dashArray}
                          strokeDashoffset={seg.dashOffset}
                          strokeLinecap="butt"
                        />
                      ))}
                    </svg>

                    {/* Center Total */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        Total
                      </span>
                      <span className="text-2xl font-extrabold text-[#141413] tabular-nums">
                        {summary.totalCalories.toLocaleString("id-ID")}
                      </span>
                      <span className="text-xs font-semibold text-muted-foreground">
                        kkal
                      </span>
                    </div>
                  </div>
                </div>

                {/* Legend Breakdown */}
                <div className="space-y-2.5 border-t border-border/70 pt-4">
                  {donutSegments.map((seg) => (
                    <button
                      key={seg.key}
                      type="button"
                      onClick={() =>
                        setSportFilter((prev) =>
                          prev === seg.key ? "ALL" : seg.key
                        )
                      }
                      className={`w-full flex items-center justify-between rounded-2xl px-3 py-2.5 transition-colors cursor-pointer ${
                        sportFilter === seg.key
                          ? "bg-[#F6F6F3] border border-[#141413]/25"
                          : "hover:bg-[#F6F6F3]/70 border border-transparent"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-3.5 w-3.5 rounded-full shrink-0 border border-[#141413]/15"
                          style={{ backgroundColor: seg.color }}
                        />
                        <span className="text-sm font-bold text-[#141413]">
                          {seg.label}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          ({seg.count} sesi)
                        </span>
                      </div>
                      <div className="text-right tabular-nums">
                        <span className="text-sm font-extrabold text-[#141413]">
                          {seg.kcal} kkal
                        </span>
                        <span className="ml-2 text-xs font-bold text-muted-foreground">
                          {seg.percent}%
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </motion.section>

              {/* RIGHT (7 cols): ACTIVITY HISTORY LIST */}
              <motion.section
                variants={fadeSlideUp}
                initial="initial"
                animate="animate"
                transition={{ duration: 0.35, delay: 0.12, ease: "easeOut" }}
                className="lg:col-span-7 rounded-3xl bg-white border border-border p-5 sm:p-6 shadow-[0_10px_30px_rgba(20,20,19,0.06)] flex flex-col gap-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#141413]">
                      Riwayat Aktivitas
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Klik sesi untuk melihat detail lengkap
                    </p>
                  </div>

                  <div className="relative" ref={filterRef}>
                    <button
                      type="button"
                      onClick={() => setFilterOpen((v) => !v)}
                      className={`flex h-10 w-44 items-center justify-between gap-2 rounded-xl border px-3.5 text-xs font-bold text-[#141413] transition-colors cursor-pointer ${
                        filterOpen
                          ? "border-[#141413] bg-white"
                          : "border-border bg-[#F6F6F3] hover:border-[#141413]/40"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        {SPORT_FILTERS.find((f) => f.key === sportFilter)
                          ?.label ?? "Semua"}
                      </span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 text-muted-foreground transition-transform ${
                          filterOpen ? "rotate-180 text-[#141413]" : ""
                        }`}
                      />
                    </button>

                    <AnimatePresence>
                      {filterOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.14 }}
                          className="absolute right-0 mt-1.5 w-44 z-30 rounded-2xl border border-border bg-white p-1.5 shadow-[0_12px_28px_rgba(20,20,19,0.12)]"
                        >
                          {SPORT_FILTERS.map((f) => {
                            const active = sportFilter === f.key;
                            return (
                              <button
                                key={f.key}
                                type="button"
                                onClick={() => {
                                  setSportFilter(f.key);
                                  setFilterOpen(false);
                                }}
                                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                                  active
                                    ? "bg-[#FFE766] text-[#141413]"
                                    : "text-[#141413] hover:bg-[#F6F6F3]"
                                }`}
                              >
                                <span>{f.label}</span>
                                {active && (
                                  <Check
                                    className="h-3.5 w-3.5"
                                    strokeWidth={2.5}
                                  />
                                )}
                              </button>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {filteredActivities.length === 0 ? (
                  <div className="flex-1 min-h-[240px] rounded-2xl border border-dashed border-border bg-[#F6F6F3]/60 px-6 py-12 flex flex-col items-center justify-center text-center gap-2.5">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white border border-border text-[#141413] shadow-xs">
                      <Activity className="h-5 w-5" strokeWidth={2.2} />
                    </span>
                    <p className="text-sm font-extrabold text-[#141413]">
                      Belum ada aktivitas pada kategori ini
                    </p>
                    <p className="text-xs text-muted-foreground max-w-xs">
                      Aktivitas barumu di aplikasi Strava akan otomatis muncul
                      di sini secara berkala.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-border/70">
                    {filteredActivities.map((act) => {
                      const Icon = getSportIcon(act.sport_type || act.type);
                      const kcal = estimateCalories(act);
                      const dateStr = new Date(
                        act.start_date
                      ).toLocaleDateString("id-ID", {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      });

                      return (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() => setSelectedActivity(act)}
                          className="group w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 first:pt-1 last:pb-1 hover:bg-[#F6F6F3]/70 -mx-2 px-2 rounded-2xl transition-colors text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            {act.photo_url ? (
                              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl border border-border bg-[#F6F6F3]">
                                <img
                                  src={act.photo_url}
                                  alt={act.name}
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full object-cover"
                                />
                                <span className="absolute bottom-0.5 right-0.5 flex h-5 w-5 items-center justify-center rounded-md bg-[#141413]/85 text-[#FFE766]">
                                  <Icon className="h-3 w-3" strokeWidth={2.4} />
                                </span>
                              </div>
                            ) : (
                              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFE766] border border-[#F0D75A] text-[#141413]">
                                <Icon className="h-5 w-5" strokeWidth={2.2} />
                              </span>
                            )}
                            <div className="min-w-0">
                              <p className="text-sm font-extrabold text-[#141413] truncate">
                                {act.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {act.sport_type || act.type || "Olahraga"} ·{" "}
                                {dateStr}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-5 pl-14 sm:pl-0">
                            <div className="flex items-center gap-4 text-xs font-bold text-muted-foreground tabular-nums">
                              <span className="inline-flex items-center gap-1">
                                <Timer className="h-3.5 w-3.5" />
                                {formatDuration(act.moving_time)}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Route className="h-3.5 w-3.5" />
                                {formatDistanceKm(act.distance)}
                              </span>
                              <span className="inline-flex items-center gap-1 text-sm font-extrabold text-[#141413]">
                                <Flame className="h-3.5 w-3.5 text-[#FC4C02]" />
                                {kcal}
                              </span>
                            </div>
                            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-[#141413] group-hover:translate-x-0.5 transition-all shrink-0" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </motion.section>
            </div>
          </>
        )}
      </div>

      {/* ===== ACTIVITY DETAIL MODAL — ALL METRICS WITH CRISP ICONS ===== */}
      <AnimatePresence>
        {selectedActivity && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setSelectedActivity(null)}
              className="absolute inset-0 bg-[#141413]/45 backdrop-blur-[1px]"
            />

            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="relative z-10 w-full max-w-md rounded-3xl bg-white border border-border p-6 shadow-2xl space-y-5"
            >
              {/* Modal Header with Sport Icon */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFE766] border border-[#F0D75A] text-[#141413]">
                    <SelectedSportIcon className="h-5 w-5" strokeWidth={2.3} />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-lg font-extrabold text-[#141413] truncate">
                      {selectedActivity.name}
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {selectedActivity.sport_type || selectedActivity.type} ·{" "}
                      {new Date(selectedActivity.start_date).toLocaleDateString(
                        "id-ID",
                        {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        }
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedActivity(null)}
                  aria-label="Tutup detail aktivitas"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F6F6F3] hover:bg-[#ECECE8] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {selectedActivity.photo_url && (
                <div className="overflow-hidden rounded-2xl border border-border bg-[#F6F6F3] aspect-[16/10]">
                  <img
                    src={selectedActivity.photo_url}
                    alt={selectedActivity.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              {/* Calories Hero Banner */}
              <div className="rounded-2xl bg-[#141413] text-white p-4 shadow-[0_6px_18px_rgba(20,20,19,0.14)] flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-[#FFE766]">
                    Estimasi Kalori Terbakar
                  </p>
                  <p className="mt-0.5 text-2xl font-extrabold tabular-nums">
                    {estimateCalories(selectedActivity)} kkal
                  </p>
                </div>
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFE766] text-[#141413]">
                  <Flame className="h-5 w-5" strokeWidth={2.3} />
                </span>
              </div>

              {/* 4 Metric Tiles — Every Single Card Equipped with an Icon */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#F6F6F3] border border-border/70 p-3.5 flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white border border-border text-[#141413]">
                    <Timer className="h-4 w-4" strokeWidth={2.2} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-muted-foreground">
                      Durasi Aktif
                    </p>
                    <p className="text-sm font-extrabold text-[#141413] tabular-nums">
                      {formatDuration(selectedActivity.moving_time)}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#F6F6F3] border border-border/70 p-3.5 flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white border border-border text-[#141413]">
                    <Route className="h-4 w-4" strokeWidth={2.2} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-muted-foreground">
                      Jarak Tempuh
                    </p>
                    <p className="text-sm font-extrabold text-[#141413] tabular-nums">
                      {formatDistanceKm(selectedActivity.distance)}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#F6F6F3] border border-border/70 p-3.5 flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white border border-border text-[#DC2626]">
                    <HeartPulse className="h-4 w-4" strokeWidth={2.2} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-muted-foreground">
                      Detak Rata-rata
                    </p>
                    <p className="text-sm font-extrabold text-[#141413] tabular-nums">
                      {selectedActivity.average_heartrate
                        ? `${Math.round(selectedActivity.average_heartrate)} bpm`
                        : "—"}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#F6F6F3] border border-border/70 p-3.5 flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white border border-border text-[#FC4C02]">
                    <Zap className="h-4 w-4" strokeWidth={2.2} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-muted-foreground">
                      Detak Maksimal
                    </p>
                    <p className="text-sm font-extrabold text-[#141413] tabular-nums">
                      {selectedActivity.max_heartrate
                        ? `${selectedActivity.max_heartrate} bpm`
                        : "—"}
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

export default function StravaPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6 pt-3">
          <div className="h-28 rounded-3xl bg-white border border-border animate-pulse" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 h-72 rounded-3xl bg-white border border-border animate-pulse" />
            <div className="lg:col-span-7 h-72 rounded-3xl bg-white border border-border animate-pulse" />
          </div>
        </div>
      }
    >
      <StravaPageContent />
    </Suspense>
  );
}
