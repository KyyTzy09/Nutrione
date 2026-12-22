"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  AlertCircle,
  Flame,
  Sparkles,
  Utensils,
} from "lucide-react";

import { FoodDetailForm } from "@/components/scan/FoodDetailForm";
import { useGetFoodScanByID } from "@/hooks/ScanHook";
import { useRealtimeEvent } from "@/providers/RealtimeProvider";
import { FoodInsightDto } from "@/common/dto/foodInsightDto";

const STATUS_META = {
  SUCCESS: {
    label: "Analisis Selesai",
    className: "bg-[#15803D] text-white",
    Icon: CheckCircle2,
  },
  PENDING: {
    label: "Sedang Diproses",
    className: "bg-[#FFE766] text-[#141413]",
    Icon: Clock,
  },
  FAILED: {
    label: "Analisis Gagal",
    className: "bg-[#B91C1C] text-white",
    Icon: AlertCircle,
  },
} as const;

const FOOD_TYPE_LABEL: Record<string, string> = {
  traditional: "Makanan Tradisional",
  homemade: "Masakan Rumahan",
  fast_food: "Makanan Cepat Saji",
  packaged: "Makanan Kemasan",
  dessert: "Hidangan Penutup",
  beverage: "Minuman",
  other: "Lainnya",
};

export default function ScanFoodResultPage() {
  const [insight, setInsight] = useState<FoodInsightDto | null>(null);
  const params = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();

  const foodScanId = params.get("id") || "";
  const { data: foodscanResponse, isLoading } = useGetFoodScanByID(foodScanId);

  const handleFoodscanUpdated = useCallback(() => {
    queryClient.invalidateQueries({
      queryKey: ["foodscan", foodScanId],
      refetchType: "all",
    });
  }, [queryClient, foodScanId]);

  const handleInsightUpdated = useCallback((data: FoodInsightDto) => {
    setInsight(data);
  }, []);

  useRealtimeEvent("foodscan:updated", handleFoodscanUpdated);
  useRealtimeEvent<FoodInsightDto>("insight:updated", handleInsightUpdated);

  const foodscan = foodscanResponse?.data;
  const result = foodscan?.result;
  const status = foodscan?.status ?? "PENDING";
  const statusMeta = STATUS_META[status] ?? STATUS_META.PENDING;
  const StatusIcon = statusMeta.Icon;

  const calories = Number(result?.calories_kcal ?? 0);
  const protein = Number(result?.protein_g ?? 0);
  const carbs = Number(result?.carbs_g ?? 0);
  const fat = Number(result?.fat_g ?? 0);

  // Macro kcal shares for the visual distribution bar
  const macroBars = useMemo(() => {
    const pCal = protein * 4;
    const cCal = carbs * 4;
    const fCal = fat * 9;
    const total = pCal + cCal + fCal;
    if (total <= 0) return { protein: 33, carbs: 34, fat: 33 };
    return {
      protein: Math.round((pCal / total) * 100),
      carbs: Math.round((cCal / total) * 100),
      fat: Math.round((fCal / total) * 100),
    };
  }, [protein, carbs, fat]);

  const confidencePercent = useMemo(() => {
    const raw = Number(result?.confidence ?? 0);
    if (!raw) return null;
    return raw <= 1 ? Math.round(raw * 100) : Math.round(raw);
  }, [result?.confidence]);

  const formattedDate = foodscan?.created_at
    ? new Date(foodscan.created_at).toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  const isPending = status === "PENDING";
  const vitamins = Array.isArray(result?.vitamins) ? result.vitamins : [];

  return (
    <div className="space-y-6 pt-3">
      {/* HEADER ROW — Status badge sits cleanly here, NOT stamped over the food photo */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <Link
            href="/dashboard/scanmakanan"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-[#141413] transition-colors mb-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke NutriScan
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141413]">
            {result?.food_names || "Hasil Analisis Makanan"}
          </h1>
          {formattedDate && (
            <p className="text-xs sm:text-sm text-muted-foreground tabular-nums">
              {formattedDate}
            </p>
          )}
        </div>

        <span
          className={`inline-flex w-fit items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-extrabold shadow-xs ${statusMeta.className}`}
        >
          <StatusIcon className="h-4 w-4" strokeWidth={2.4} />
          {statusMeta.label}
        </span>
      </motion.div>

      {/* MAIN 12-COL CONTENT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (5 cols): Clean Photo Card + Vitamins + AI Insight */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.05, ease: "easeOut" }}
          className="lg:col-span-5 space-y-5"
        >
          <div className="rounded-3xl bg-white border border-border/80 p-4 shadow-[0_6px_24px_rgba(20,20,19,0.04)] space-y-4">
            {/* Unobstructed food image inside padded frame */}
            <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#F6F6F3]">
              {foodscan?.image_url ? (
                <img
                  src={foodscan.image_url}
                  alt={result?.food_names || "Foto makanan"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  {isLoading ? "Memuat gambar..." : "Gambar tidak tersedia"}
                </div>
              )}
            </div>

            {/* Related Metadata */}
            <div className="grid grid-cols-2 gap-3 px-1">
              <div className="rounded-2xl bg-[#F6F6F3] p-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Kategori
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-[#141413] flex items-center gap-1.5">
                  <Utensils className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    {result?.food_type
                      ? FOOD_TYPE_LABEL[result.food_type] ?? result.food_type
                      : isPending
                      ? "Mendeteksi..."
                      : "—"}
                  </span>
                </p>
              </div>

              <div className="rounded-2xl bg-[#F6F6F3] p-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Keyakinan AI
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-[#141413] tabular-nums">
                  {confidencePercent !== null
                    ? `${confidencePercent}%`
                    : isPending
                    ? "Menghitung..."
                    : "—"}
                </p>
              </div>
            </div>

            {/* Vitamins */}
            {vitamins.length > 0 && (
              <div className="px-1 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Kandungan Vitamin & Mineral
                </p>
                <div className="flex flex-wrap gap-2">
                  {vitamins.map((v) => (
                    <span
                      key={v}
                      className="rounded-xl bg-[#141413] px-3 py-1 text-xs font-bold text-white"
                    >
                      {v}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {status === "FAILED" && (
              <button
                type="button"
                onClick={() => router.push("/dashboard/scanmakanan")}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#B91C1C] text-sm font-bold text-white hover:opacity-90 transition-opacity cursor-pointer"
              >
                <AlertCircle className="h-4 w-4" />
                Scan Ulang Foto Makanan
              </button>
            )}
          </div>

          {/* Live AI Health Note Card */}
          {insight?.personal_ai_insight && (
            <div className="rounded-3xl bg-white border border-border/80 border-l-4 border-l-[#FFE766] p-5 shadow-[0_6px_24px_rgba(20,20,19,0.04)] space-y-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#141413]" strokeWidth={2.3} />
                <h3 className="text-sm font-extrabold text-[#141413]">
                  Catatan Kesehatan AI
                </h3>
              </div>
              <p className="text-sm text-[#2A2A28] leading-relaxed">
                {insight.personal_ai_insight}
              </p>
            </div>
          )}
        </motion.div>

        {/* RIGHT COLUMN (7 cols): Unified Nutrition Card + Confirmation Form */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.1, ease: "easeOut" }}
          className="lg:col-span-7 space-y-5"
        >
          {/* Unified Nutrition Summary Card */}
          <div className="rounded-3xl bg-white border border-border/80 overflow-hidden shadow-[0_6px_24px_rgba(20,20,19,0.04)]">
            {/* Solid Charcoal Hero Calories Strip */}
            <div className="bg-[#141413] text-white p-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#FFE766]">
                  Estimasi Energi Total
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-4xl sm:text-5xl font-extrabold tracking-tight tabular-nums">
                    {isPending ? "..." : Math.round(calories)}
                  </span>
                  <span className="text-sm font-semibold text-white/75">
                    kkal
                  </span>
                </div>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFE766] text-[#141413] shrink-0">
                <Flame className="h-6 w-6" strokeWidth={2.3} />
              </div>
            </div>

            {/* Macro Proportion Bar + 3-Column Macro Row */}
            <div className="p-6 space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                  <span>Komposisi Makronutrisi</span>
                  <span>
                    {macroBars.protein}% / {macroBars.carbs}% / {macroBars.fat}%
                  </span>
                </div>
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#ECECE8]">
                  <div
                    className="h-full bg-[#2563EB] transition-all duration-300"
                    style={{ width: `${macroBars.protein}%` }}
                  />
                  <div
                    className="h-full bg-[#FFE766] transition-all duration-300"
                    style={{ width: `${macroBars.carbs}%` }}
                  />
                  <div
                    className="h-full bg-[#DC2626] transition-all duration-300"
                    style={{ width: `${macroBars.fat}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-2xl bg-[#F6F6F3] p-4 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" />
                    Protein
                  </div>
                  <p className="text-2xl font-extrabold text-[#141413] tabular-nums">
                    {isPending ? "…" : Math.round(protein)}
                    <span className="ml-1 text-xs font-semibold text-muted-foreground">
                      g
                    </span>
                  </p>
                </div>

                <div className="rounded-2xl bg-[#F6F6F3] p-4 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#FFE766] border border-[#141413]/20" />
                    Karbohidrat
                  </div>
                  <p className="text-2xl font-extrabold text-[#141413] tabular-nums">
                    {isPending ? "…" : Math.round(carbs)}
                    <span className="ml-1 text-xs font-semibold text-muted-foreground">
                      g
                    </span>
                  </p>
                </div>

                <div className="rounded-2xl bg-[#F6F6F3] p-4 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" />
                    Lemak
                  </div>
                  <p className="text-2xl font-extrabold text-[#141413] tabular-nums">
                    {isPending ? "…" : Math.round(fat)}
                    <span className="ml-1 text-xs font-semibold text-muted-foreground">
                      g
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Confirmation Form */}
          <FoodDetailForm
            defaultFoodName={result?.food_names || ""}
            nutrition={{
              calories,
              protein,
              fat,
              carbohydrate: carbs,
            }}
          />
        </motion.div>
      </div>
    </div>
  );
}
