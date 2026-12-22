"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  Camera,
  CheckCircle2,
  Clock,
  AlertCircle,
  ChevronRight,
  ChevronDown,
  Check,
  Search,
  ArrowUpDown,
  Loader2,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

import BtnScan from "@/components/scan/BtnScan";
import { useGetUserScans } from "@/hooks/ScanHook";
import { useRealtimeEvent } from "@/providers/RealtimeProvider";
import type { FoodScanModel } from "@/common/model/foodscan";

type FilterStatus = "ALL" | "SUCCESS" | "PENDING" | "FAILED";
type SortOption = "newest" | "oldest" | "cal_desc" | "cal_asc";

const PAGE_BATCH_SIZE = 8;

const STATUS_META: Record<
  FoodScanModel["status"],
  {
    label: string;
    className: string;
    Icon: React.ElementType;
  }
> = {
  SUCCESS: {
    label: "Selesai",
    className: "bg-[#15803D] text-white",
    Icon: CheckCircle2,
  },
  PENDING: {
    label: "Diproses",
    className: "bg-[#FFE766] text-[#141413]",
    Icon: Clock,
  },
  FAILED: {
    label: "Tidak Valid",
    className: "bg-[#B91C1C] text-white",
    Icon: AlertCircle,
  },
};

const FILTERS: { key: FilterStatus; label: string }[] = [
  { key: "ALL", label: "Semua" },
  { key: "SUCCESS", label: "Selesai" },
  { key: "PENDING", label: "Diproses" },
  { key: "FAILED", label: "Tidak Valid" },
];

const SORT_OPTIONS: { key: SortOption; label: string }[] = [
  { key: "newest", label: "Terbaru" },
  { key: "oldest", label: "Terlama" },
  { key: "cal_desc", label: "Kalori Tertinggi" },
  { key: "cal_asc", label: "Kalori Terendah" },
];

export default function ScanMakananPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("ALL");
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [sortOpen, setSortOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_BATCH_SIZE);

  const sortRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const { data: scansResponse, isLoading } = useGetUserScans();

  // Real-time status refresh when backend finishes analyzing a photo
  const handleScanUpdated = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["userFoodScans"] });
  }, [queryClient]);

  useRealtimeEvent("foodscan:updated", handleScanUpdated);

  // Close sort dropdown on outside click
  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setSortOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const allScans: FoodScanModel[] = useMemo(() => {
    const list = scansResponse?.data;
    return Array.isArray(list) ? list : [];
  }, [scansResponse]);

  const counts = useMemo(
    () => ({
      ALL: allScans.length,
      SUCCESS: allScans.filter((s) => s.status === "SUCCESS").length,
      PENDING: allScans.filter((s) => s.status === "PENDING").length,
      FAILED: allScans.filter((s) => s.status === "FAILED").length,
    }),
    [allScans]
  );

  // Apply filter, search, and sort
  const processedScans = useMemo(() => {
    let list =
      statusFilter === "ALL"
        ? [...allScans]
        : allScans.filter((s) => s.status === statusFilter);

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((s) =>
        (s.result?.food_names || "").toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => {
      if (sortBy === "newest") {
        return (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      }
      if (sortBy === "oldest") {
        return (
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        );
      }
      const calA = Number(a.result?.calories_kcal ?? 0);
      const calB = Number(b.result?.calories_kcal ?? 0);
      return sortBy === "cal_desc" ? calB - calA : calA - calB;
    });

    return list;
  }, [allScans, statusFilter, searchQuery, sortBy]);

  // Reset infinite scroll batch when filters/sorting change
  useEffect(() => {
    setVisibleCount(PAGE_BATCH_SIZE);
  }, [statusFilter, searchQuery, sortBy]);

  const visibleScans = useMemo(
    () => processedScans.slice(0, visibleCount),
    [processedScans, visibleCount]
  );
  const hasMore = visibleCount < processedScans.length;

  // IntersectionObserver for Infinite Scroll
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) =>
            Math.min(prev + PAGE_BATCH_SIZE, processedScans.length)
          );
        }
      },
      { rootMargin: "160px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, processedScans.length]);

  const activeSortLabel =
    SORT_OPTIONS.find((o) => o.key === sortBy)?.label ?? "Terbaru";

  return (
    <div className="space-y-8 pt-3">
      {/* ===== 1. HERO SCAN SPOTLIGHT (PRIMARY FOCUS) ===== */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: "easeOut" }}
        className="rounded-3xl bg-white border border-border p-6 sm:p-8 shadow-[0_10px_30px_rgba(20,20,19,0.06)] space-y-6"
      >
        <div className="space-y-1.5">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141413]">
            Scan Makananmu Sekarang
          </h1>
          <p className="text-sm sm:text-[15px] text-muted-foreground max-w-2xl leading-relaxed">
            Gunakan kamera langsung atau unggah foto makanan untuk menghitung
            kalori, makronutrisi, dan vitamin secara otomatis.
          </p>
        </div>

        {/* Interactive Upload + Live Camera Component */}
        <BtnScan />
      </motion.section>

      {/* ===== 2. RIWAYAT SCAN — FILTERING, SORTING & INFINITE SCROLL ===== */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.08, ease: "easeOut" }}
        className="rounded-3xl bg-white border border-border p-5 sm:p-6 shadow-[0_10px_30px_rgba(20,20,19,0.05)] space-y-5"
      >
        {/* Top Toolbar: Title + Search + Sort Dropdown */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-[#141413]">
              Riwayat Scan Makanan
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
              Menampilkan {visibleScans.length} dari {processedScans.length}{" "}
              hasil
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {/* Search by food name */}
            <div className="flex items-center gap-2 rounded-xl border border-border bg-[#F6F6F3] focus-within:border-[#141413] focus-within:bg-white px-3 h-10 transition-colors">
              <Search className="h-4 w-4 text-muted-foreground shrink-0" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama makanan..."
                className="w-full sm:w-48 bg-transparent text-xs font-medium text-[#141413] placeholder:text-muted-foreground outline-none"
              />
            </div>

            {/* Custom Themed Sort Dropdown */}
            <div className="relative" ref={sortRef}>
              <button
                type="button"
                onClick={() => setSortOpen((v) => !v)}
                className={`flex h-10 w-full sm:w-44 items-center justify-between gap-2 rounded-xl border px-3.5 text-xs font-bold text-[#141413] transition-colors cursor-pointer ${
                  sortOpen
                    ? "border-[#141413] bg-white"
                    : "border-border bg-[#F6F6F3] hover:border-[#141413]/40"
                }`}
              >
                <span className="inline-flex items-center gap-1.5 truncate">
                  <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  {activeSortLabel}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-muted-foreground transition-transform ${
                    sortOpen ? "rotate-180 text-[#141413]" : ""
                  }`}
                />
              </button>

              <AnimatePresence>
                {sortOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 mt-1.5 w-48 z-30 rounded-2xl border border-border bg-white p-1.5 shadow-[0_12px_28px_rgba(20,20,19,0.12)]"
                  >
                    {SORT_OPTIONS.map((opt) => {
                      const active = opt.key === sortBy;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => {
                            setSortBy(opt.key);
                            setSortOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                            active
                              ? "bg-[#FFE766] text-[#141413]"
                              : "text-[#141413] hover:bg-[#F6F6F3]"
                          }`}
                        >
                          <span>{opt.label}</span>
                          {active && (
                            <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                          )}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Status Filter Pills — Horizontal scroll row with padding & auto-center on click */}
        <div className="border-b border-border/70 pb-4">
          <div className="flex items-center gap-2 overflow-x-auto flex-nowrap px-1 py-0.5 chat-scrollbar">
            {FILTERS.map((f) => {
              const active = statusFilter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={(e) => {
                    setStatusFilter(f.key);
                    e.currentTarget.scrollIntoView({
                      behavior: "smooth",
                      inline: "center",
                      block: "nearest",
                    });
                  }}
                  className={`shrink-0 whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                    active
                      ? "bg-[#141413] text-white"
                      : "bg-[#F6F6F3] text-[#5C5A55] hover:bg-[#ECECE8] hover:text-[#141413]"
                  }`}
                >
                  {f.label} ({counts[f.key]})
                </button>
              );
            })}
          </div>
        </div>

        {/* Infinite Scroll List */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-14 text-muted-foreground gap-2.5">
            <Loader2 className="h-6 w-6 animate-spin text-[#141413]" />
            <p className="text-sm font-medium">Memuat riwayat scan...</p>
          </div>
        ) : visibleScans.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-[#F6F6F3]/60 px-6 py-12 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFE766] text-[#141413]">
              <Camera className="h-5 w-5" strokeWidth={2.2} />
            </div>
            <p className="text-sm font-bold text-[#141413]">
              Tidak ada riwayat scan yang cocok
            </p>
            <p className="mt-1 text-xs text-muted-foreground max-w-xs">
              Mulai scan makanan di panel atas atau ubah filter pencarianmu.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {visibleScans.map((scan) => {
                const meta = STATUS_META[scan.status] ?? STATUS_META.PENDING;
                const StatusIcon = meta.Icon;
                const scanDate = new Date(scan.created_at).toLocaleDateString(
                  "id-ID",
                  {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  }
                );

                return (
                  <Link
                    key={scan.id}
                    href={`/dashboard/scanmakanan/result?id=${scan.id}`}
                    className="group flex items-center gap-3.5 rounded-2xl border border-border bg-white p-3 shadow-[0_2px_8px_rgba(20,20,19,0.04)] hover:border-[#141413]/35 hover:shadow-[0_6px_16px_rgba(20,20,19,0.07)] transition-all"
                  >
                    <div className="h-18 w-18 shrink-0 overflow-hidden rounded-xl bg-[#F6F6F3] border border-border/70">
                      <img
                        src={scan.image_url}
                        alt={scan.result?.food_names || "Foto makanan"}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-extrabold text-[#141413] truncate">
                          {scan.result?.food_names ||
                            (scan.status === "PENDING"
                              ? "Sedang dianalisis AI..."
                              : scan.status === "FAILED"
                              ? "Analisis tidak berhasil"
                              : "Hasil Scan Makanan")}
                        </p>
                        <span
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold shrink-0 ${meta.className}`}
                        >
                          <StatusIcon className="h-3 w-3" strokeWidth={2.4} />
                          {meta.label}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {scanDate}
                        {typeof scan.result?.calories_kcal === "number" &&
                          scan.result.calories_kcal > 0 &&
                          ` · ${Math.round(scan.result.calories_kcal)} kkal`}
                      </p>
                    </div>

                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-[#141413] group-hover:translate-x-0.5 transition-all" />
                  </Link>
                );
              })}
            </div>

            {/* Infinite Scroll Sentinel */}
            <div
              ref={sentinelRef}
              className="flex items-center justify-center pt-2"
            >
              {hasMore ? (
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#141413]" />
                  Memuat riwayat berikutnya...
                </span>
              ) : (
                <span className="text-xs font-medium text-muted-foreground">
                  Semua riwayat scan sudah ditampilkan
                </span>
              )}
            </div>
          </>
        )}
      </motion.section>
    </div>
  );
}
