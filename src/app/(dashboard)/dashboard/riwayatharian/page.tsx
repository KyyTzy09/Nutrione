"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Sunrise,
  Sun,
  Moon,
  Cookie,
  Utensils,
  Flame,
  Loader2,
  Plus,
  Scan,
  Sparkles,
  X,
} from "lucide-react";

import { useGetUserMeals } from "@/hooks/useUserMeal";
import { UserMeal } from "@/common/dto/usermealDto";
import { UserMealForm } from "@/components/riwayatharian/UserMealForm";

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const MEAL_TIME_META: Record<
  string,
  { label: string; Icon: React.ElementType; order: number }
> = {
  BREAKFAST: { label: "Makan Pagi", Icon: Sunrise, order: 1 },
  LUNCH: { label: "Makan Siang", Icon: Sun, order: 2 },
  DINNER: { label: "Makan Malam", Icon: Moon, order: 3 },
  SNACK: { label: "Camilan", Icon: Cookie, order: 4 },
};

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function buildMonthGrid(year: number, month: number) {
  const firstOfMonth = new Date(year, month, 1);
  const startDayOffset = (firstOfMonth.getDay() + 6) % 7;
  const gridStart = new Date(year, month, 1 - startDayOffset);

  const cells: {
    key: string;
    date: Date;
    dayNum: number;
    inCurrentMonth: boolean;
  }[] = [];

  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    cells.push({
      key: toDateKey(d),
      date: d,
      dayNum: d.getDate(),
      inCurrentMonth: d.getMonth() === month,
    });
  }

  const lastRowAllOutside = cells.slice(35).every((c) => !c.inCurrentMonth);
  return lastRowAllOutside ? cells.slice(0, 35) : cells;
}

const fadeSlideUp = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
};

export default function RiwayatHarianPage() {
  const searchParams = useSearchParams();
  const searchQuery = (searchParams.get("q") || "").trim().toLowerCase();

  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => toDateKey(today), [today]);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedKey, setSelectedKey] = useState(todayKey);
  const [showAddModal, setShowAddModal] = useState(false);

  const { data: mealsResp, isLoading } = useGetUserMeals(1, 100);

  const allMeals: UserMeal[] = useMemo(() => {
    const raw = mealsResp?.data;
    if (!Array.isArray(raw)) return [];
    if (!searchQuery) return raw;
    return raw.filter((m) =>
      (m.food_names || "").toLowerCase().includes(searchQuery)
    );
  }, [mealsResp, searchQuery]);

  const mealsByDate = useMemo(() => {
    const map = new Map<string, UserMeal[]>();
    for (const meal of allMeals) {
      if (!meal.created_at) continue;
      const key = toDateKey(new Date(meal.created_at));
      const list = map.get(key) ?? [];
      list.push(meal);
      map.set(key, list);
    }
    return map;
  }, [allMeals]);

  const monthCells = useMemo(
    () => buildMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const isAtCurrentMonth =
    viewYear > today.getFullYear() ||
    (viewYear === today.getFullYear() && viewMonth >= today.getMonth());

  const selectedDateObj = useMemo(() => {
    const [y, m, d] = selectedKey.split("-").map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  }, [selectedKey]);

  const selectedMeals = useMemo(() => {
    const list = mealsByDate.get(selectedKey) ?? [];
    return [...list].sort((a, b) => {
      const oa = MEAL_TIME_META[a.time]?.order ?? 9;
      const ob = MEAL_TIME_META[b.time]?.order ?? 9;
      if (oa !== ob) return oa - ob;
      return (
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
    });
  }, [mealsByDate, selectedKey]);

  const selectedTotals = useMemo(() => {
    return selectedMeals.reduce(
      (acc, m) => ({
        calories: acc.calories + Number(m.Calories ?? 0),
        protein: acc.protein + Number(m.Protein ?? 0),
        carbs: acc.carbs + Number(m.Carbs ?? 0),
        fat: acc.fat + Number(m.Fat ?? 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }, [selectedMeals]);

  const dailyNote = useMemo(() => {
    if (selectedMeals.length === 0) {
      return "Belum ada asupan tercatat pada tanggal ini. Gunakan tombol di bawah untuk mencatat atau memindai makanan.";
    }
    const kcal = Math.round(selectedTotals.calories);
    const protein = Math.round(selectedTotals.protein);
    if (kcal < 1200) {
      return `Total asupan baru ${kcal} kkal (${selectedMeals.length} sesi). Pastikan makan utama tercukupi agar energi harian tetap stabil.`;
    }
    if (protein < 45) {
      return `Kalori tercatat ${kcal} kkal, namun protein masih ${protein}g. Pertimbangkan menambah sumber protein seperti telur, ikan, atau tempe.`;
    }
    return `Asupan ${kcal} kkal dengan ${protein}g protein sudah cukup terjaga pada hari ini.`;
  }, [selectedMeals.length, selectedTotals]);

  const monthTitle = new Date(viewYear, viewMonth, 1).toLocaleDateString(
    "id-ID",
    { month: "long", year: "numeric" }
  );

  const selectedWeekday = selectedDateObj.toLocaleDateString("id-ID", {
    weekday: "long",
  });
  const selectedFullDate = selectedDateObj.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (isAtCurrentMonth) return;
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setSelectedKey(todayKey);
  };

  return (
    <>
      <div className="space-y-6 pt-3">
        {/* HEADER ROW */}
        <motion.div
          variants={fadeSlideUp}
          initial="initial"
          animate="animate"
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
        >
          <div className="space-y-1">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141413]">
              Riwayat Harian
            </h1>
            <p className="text-sm sm:text-[15px] text-muted-foreground max-w-2xl leading-relaxed">
              {searchQuery
                ? `Menampilkan catatan makanan dengan kata kunci "${searchQuery}".`
                : "Telusuri kalender asupan makan dan rincian nutrisi harianmu di satu tempat."}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleJumpToday}
              className="inline-flex h-10 items-center justify-center rounded-2xl bg-white border border-border shadow-xs hover:bg-[#ECECE8] px-4 text-sm font-bold text-[#141413] transition-colors cursor-pointer"
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-2xl bg-[#FFE766] border border-[#F0D75A] shadow-xs hover:bg-[#F5D63D] px-4 text-sm font-extrabold text-[#141413] transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" strokeWidth={2.5} />
              Tambah Manual
            </button>
          </div>
        </motion.div>

        {/* MAIN 2-COLUMN LAYOUT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT (8 cols): MONTHLY MEAL CALENDAR */}
          <motion.section
            variants={fadeSlideUp}
            initial="initial"
            animate="animate"
            transition={{ duration: 0.35, delay: 0.05, ease: "easeOut" }}
            className="lg:col-span-8 rounded-3xl bg-white border border-border p-5 sm:p-6 shadow-[0_10px_30px_rgba(20,20,19,0.06)] space-y-5"
          >
            {/* Month Header */}
            <div className="flex items-center justify-between">
              <h2 className="text-lg sm:text-xl font-extrabold text-[#141413] capitalize">
                {monthTitle}
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  aria-label="Bulan sebelumnya"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F6F6F3] border border-border/70 hover:bg-[#ECECE8] text-[#141413] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  disabled={isAtCurrentMonth}
                  aria-label="Bulan berikutnya"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F6F6F3] border border-border/70 hover:bg-[#ECECE8] text-[#141413] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Weekday Labels */}
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5 text-center">
              {WEEKDAYS.map((day) => (
                <span
                  key={day}
                  className="text-[11px] sm:text-xs font-bold text-muted-foreground py-1"
                >
                  {day}
                </span>
              ))}
            </div>

            {/* Calendar Grid — Responsive & tactile tiles on mobile and desktop */}
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5">
              {monthCells.map((cell) => {
                const isFuture = cell.key > todayKey;
                const dayMeals = mealsByDate.get(cell.key) ?? [];
                const isSelected = cell.key === selectedKey;
                const isToday = cell.key === todayKey;
                const dotCount = Math.min(dayMeals.length, 3);

                return (
                  <button
                    key={cell.key}
                    type="button"
                    disabled={isFuture}
                    onClick={() => {
                      if (isFuture) return;
                      setSelectedKey(cell.key);
                      if (!cell.inCurrentMonth) {
                        setViewYear(cell.date.getFullYear());
                        setViewMonth(cell.date.getMonth());
                      }
                    }}
                    className={`relative flex aspect-square sm:aspect-auto sm:h-20 flex-col items-center justify-center gap-0.5 sm:gap-1 rounded-xl sm:rounded-2xl border p-1 transition-all ${
                      isFuture
                        ? "bg-[#EFEFED] border-[#E2DFD7] text-[#9A968E] shadow-[0_1px_3px_rgba(20,20,19,0.03)] cursor-not-allowed"
                        : isSelected
                        ? "bg-[#FFE766] border-[#E6C938] text-[#141413] shadow-[0_8px_20px_rgba(20,20,19,0.12)] cursor-pointer"
                        : cell.inCurrentMonth
                        ? "bg-white border-[#E4E1D9] text-[#141413] shadow-[0_2px_8px_rgba(20,20,19,0.05)] hover:border-[#141413]/35 hover:shadow-[0_4px_12px_rgba(20,20,19,0.08)] cursor-pointer"
                        : "bg-[#F8F7F4] border-[#ECE9E2] text-[#7D7971] shadow-[0_1px_4px_rgba(20,20,19,0.03)] hover:border-[#141413]/25 cursor-pointer"
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full text-xs sm:text-sm font-extrabold tabular-nums ${
                        isSelected
                          ? "ring-2 ring-[#141413]/30"
                          : isToday
                          ? "bg-[#141413] text-white"
                          : ""
                      }`}
                    >
                      {cell.dayNum}
                    </span>

                    <span className="flex h-1.5 items-center gap-1">
                      {!isFuture &&
                        dotCount > 0 &&
                        Array.from({ length: dotCount }).map((_, idx) => (
                          <span
                            key={idx}
                            className={`h-1.5 w-1.5 rounded-full ${
                              isSelected
                                ? "bg-[#141413]"
                                : cell.inCurrentMonth
                                ? "bg-[#C99700]"
                                : "bg-[#9A968E]"
                            }`}
                          />
                        ))}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.section>

          {/* RIGHT (4 cols): SELECTED DAY AGENDA + RICH MACRO CARDS + INSIGHT + 2 BUTTONS */}
          <motion.aside
            variants={fadeSlideUp}
            initial="initial"
            animate="animate"
            transition={{ duration: 0.35, delay: 0.1, ease: "easeOut" }}
            className="lg:col-span-4 lg:sticky lg:top-22 rounded-3xl bg-white border border-border p-5 sm:p-6 shadow-[0_10px_30px_rgba(20,20,19,0.06)] flex flex-col gap-5"
          >
            {/* Selected Day Header */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-[#141413] capitalize">
                  {selectedWeekday}
                </h2>
                <p className="text-xs font-medium text-muted-foreground mt-0.5">
                  {selectedFullDate}
                </p>
              </div>

              <span className="flex h-8 min-w-8 items-center justify-center rounded-xl bg-[#FFE766] border border-[#F0D75A] px-2.5 text-xs font-extrabold text-[#141413] tabular-nums shadow-xs">
                {selectedMeals.length}
              </span>
            </div>

            {/* Varied Nutrition Summary: Solid Charcoal Calories Hero + 3 Clear Macro Cards */}
            <div className="space-y-3">
              <div className="rounded-2xl bg-[#141413] text-white p-4 shadow-[0_6px_18px_rgba(20,20,19,0.14)] flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFE766]">
                    Total Asupan Energi
                  </p>
                  <p className="mt-1 text-2xl font-extrabold tabular-nums">
                    {Math.round(selectedTotals.calories)}{" "}
                    <span className="text-xs font-semibold text-white/70">
                      kkal
                    </span>
                  </p>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFE766] text-[#141413] shrink-0">
                  <Flame className="h-5 w-5" strokeWidth={2.3} />
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl bg-white border border-border p-3 shadow-[0_3px_10px_rgba(20,20,19,0.05)] space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
                    <span className="h-2 w-2 rounded-full bg-[#2563EB] shrink-0" />
                    <span className="truncate">Protein</span>
                  </div>
                  <p className="text-base font-extrabold text-[#141413] tabular-nums">
                    {Math.round(selectedTotals.protein)}
                    <span className="ml-0.5 text-[11px] font-semibold text-muted-foreground">
                      g
                    </span>
                  </p>
                </div>

                <div className="rounded-2xl bg-white border border-border p-3 shadow-[0_3px_10px_rgba(20,20,19,0.05)] space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
                    <span className="h-2 w-2 rounded-full bg-[#EAB308] shrink-0" />
                    <span className="truncate">Karbo</span>
                  </div>
                  <p className="text-base font-extrabold text-[#141413] tabular-nums">
                    {Math.round(selectedTotals.carbs)}
                    <span className="ml-0.5 text-[11px] font-semibold text-muted-foreground">
                      g
                    </span>
                  </p>
                </div>

                <div className="rounded-2xl bg-white border border-border p-3 shadow-[0_3px_10px_rgba(20,20,19,0.05)] space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
                    <span className="h-2 w-2 rounded-full bg-[#DC2626] shrink-0" />
                    <span className="truncate">Lemak</span>
                  </div>
                  <p className="text-base font-extrabold text-[#141413] tabular-nums">
                    {Math.round(selectedTotals.fat)}
                    <span className="ml-0.5 text-[11px] font-semibold text-muted-foreground">
                      g
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {/* Selected Day Meal Timeline */}
            <div className="min-h-[140px] max-h-[280px] overflow-y-auto chat-scrollbar pr-1">
              {isLoading ? (
                <div className="flex items-center justify-center py-10 text-muted-foreground gap-2 text-xs font-medium">
                  <Loader2 className="h-4 w-4 animate-spin text-[#141413]" />
                  Memuat catatan...
                </div>
              ) : (
                <AnimatePresence mode="wait">
                  <motion.div
                    key={selectedKey}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    className="space-y-3"
                  >
                    {selectedMeals.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-border bg-[#F6F6F3]/60 px-4 py-8 text-center">
                        <p className="text-sm font-bold text-[#141413]">
                          Belum ada catatan makan
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Tambahkan makanan secara manual atau pindai lewat
                          NutriScan.
                        </p>
                      </div>
                    ) : (
                      selectedMeals.map((meal) => {
                        const meta = MEAL_TIME_META[meal.time] ?? {
                          label: meal.time || "Makan",
                          Icon: Utensils,
                          order: 9,
                        };
                        const MealIcon = meta.Icon;

                        return (
                          <div
                            key={meal.id}
                            className="space-y-1.5 border-b border-border/70 pb-3 last:border-none last:pb-0"
                          >
                            <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                              {meta.label}
                            </p>
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F6F6F3] border border-border/60 text-[#141413]">
                                  <MealIcon className="h-4 w-4" strokeWidth={2.1} />
                                </span>
                                <div className="min-w-0">
                                  <p className="text-sm font-extrabold text-[#141413] truncate">
                                    {meal.food_names}
                                  </p>
                                  <p className="text-[11px] text-muted-foreground tabular-nums">
                                    Protein {Math.round(Number(meal.Protein ?? 0))}g · Karbo{" "}
                                    {Math.round(Number(meal.Carbs ?? 0))}g · Lemak{" "}
                                    {Math.round(Number(meal.Fat ?? 0))}g
                                  </p>
                                </div>
                              </div>
                              <span className="shrink-0 text-xs font-extrabold text-[#141413] tabular-nums">
                                {Math.round(Number(meal.Calories ?? 0))} kkal
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </motion.div>
                </AnimatePresence>
              )}
            </div>

            {/* Smart Daily Insight Card */}
            <div className="rounded-2xl bg-[#F6F6F3] border border-border/70 border-l-4 border-l-[#FFE766] p-3.5 shadow-[0_2px_8px_rgba(20,20,19,0.04)] space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#141413]">
                <Sparkles className="h-3.5 w-3.5" strokeWidth={2.3} />
                Ringkasan Hari Ini
              </div>
              <p className="text-xs text-[#2A2A28] leading-relaxed">
                {dailyNote}
              </p>
            </div>

            {/* 2 Clean Action Buttons */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl bg-[#FFE766] border border-[#F0D75A] shadow-xs hover:bg-[#F5D63D] px-3 text-xs font-extrabold text-[#141413] transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" strokeWidth={2.5} />
                Tambah Manual
              </button>

              <Link
                href="/dashboard/scanmakanan"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl bg-[#141413] shadow-xs hover:bg-[#2A2A28] px-3 text-xs font-bold text-white transition-colors"
              >
                <Scan className="h-4 w-4" strokeWidth={2.2} />
                Scan Makanan
              </Link>
            </div>
          </motion.aside>
        </div>
      </div>

      {/* MODAL TAMBAH MAKANAN MANUAL */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-[#141413]/45 backdrop-blur-[1px]"
            />

            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="relative z-10 w-full max-w-md rounded-3xl bg-white border border-border p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-[#141413]">
                    Tambah Makanan Manual
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Catat nama makanan beserta estimasi kalori & makronutrisinya.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  aria-label="Tutup modal"
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F6F6F3] hover:bg-[#ECECE8] text-[#141413] transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <UserMealForm
                onSuccess={() => setShowAddModal(false)}
                onCancel={() => setShowAddModal(false)}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
