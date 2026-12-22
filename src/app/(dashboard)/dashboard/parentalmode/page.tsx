"use client";

import React, { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import {
  Users,
  Plus,
  LayoutGrid,
  List,
  Flame,
  ChevronRight,
  X,
  Trash2,
  BarChart3,
  HeartHandshake,
  Link2,
  Pencil,
  Loader2,
  Check,
} from "lucide-react";

import {
  useGetFamily,
  useDeleteFamily,
  useUpdateFamily,
} from "@/hooks/useFamily";
import { useGetFamilyMembers } from "@/hooks/useMember";
import { useProfile } from "@/hooks/useProfile";
import { InviteMemberModal } from "@/components/parentalmode/InviteMemberModal";
import { userStore } from "@/common/lib/store";
import { useStore } from "@tanstack/react-store";
import { useRealtimeEvent } from "@/providers/RealtimeProvider";

type ViewMode = "grid" | "list";
type ChartPeriod = "today" | "7d";

function computeMemberTargetCalories(profileObj?: Record<string, unknown>): number {
  if (!profileObj) return 2000;
  const heightCm = Number(profileObj.height_cm ?? profileObj.HeightCM ?? 0);
  const weightKg = Number(profileObj.weight_kg ?? profileObj.WeightKG ?? 0);
  if (!heightCm || !weightKg || heightCm <= 0 || weightKg <= 0) return 2000;

  let age = 25;
  const dobRaw = profileObj.date_of_birth ?? profileObj.DateOfBirth;
  if (dobRaw) {
    const birth = new Date(String(dobRaw));
    if (!Number.isNaN(birth.getTime())) {
      const today = new Date();
      age = today.getFullYear() - birth.getFullYear();
      const md = today.getMonth() - birth.getMonth();
      if (md < 0 || (md === 0 && today.getDate() < birth.getDate())) age--;
      if (age < 5 || age > 110) age = 25;
    }
  }

  const genderRaw = String(profileObj.gender ?? profileObj.Gender ?? "").toUpperCase();
  const isFemale =
    genderRaw === "FEMALE" || genderRaw === "PEREMPUAN" || genderRaw === "P";
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + (isFemale ? -161 : 5);

  const actRaw = String(
    profileObj.activity_level ?? profileObj.ActivityLevel ?? "MODERATE"
  ).toUpperCase();
  const multiplierMap: Record<string, number> = {
    SEDENTARY: 1.2,
    LIGHT: 1.375,
    MODERATE: 1.55,
    ACTIVE: 1.725,
    VERY_ACTIVE: 1.9,
  };
  const multiplier = multiplierMap[actRaw] ?? 1.55;
  const tdee = Math.round(bmr * multiplier);
  return tdee >= 1000 && tdee <= 5000 ? tdee : 2000;
}

interface MemberMealItem {
  id: string;
  name: string;
  time: string;
  calories: number;
}

interface DisplayMember {
  id: string;
  name: string;
  role: string;
  isCurrentUser?: boolean;
  avatar?: string;
  todayCalories: number;
  targetCalories: number;
  protein: number;
  carbs: number;
  fat: number;
  weeklyCalories: { day: string; kcal: number }[];
  todayMeals: MemberMealItem[];
}

interface DisplayFamily {
  id: string;
  name: string;
  description: string;
  members: DisplayMember[];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AG";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function getMacroPercent(protein: number, carbs: number, fat: number) {
  const pCal = protein * 4;
  const cCal = carbs * 4;
  const fCal = fat * 9;
  const total = pCal + cCal + fCal;
  if (total <= 0) return { p: 33, c: 34, f: 33 };
  return {
    p: Math.round((pCal / total) * 100),
    c: Math.round((cCal / total) * 100),
    f: Math.round((fCal / total) * 100),
  };
}

const fadeSlideUp = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
};

export default function ParentalModePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const currentUser = useStore(userStore);
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [chartPeriod, setChartPeriod] = useState<ChartPeriod>("today");
  const [selectedMember, setSelectedMember] = useState<DisplayMember | null>(
    null
  );
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");

  const { data: familyResp, isLoading: loadingFamily } = useGetFamily();
  const { useCurrentProfile } = useProfile();
  const { data: profile, isLoading: loadingProfile } = useCurrentProfile();
  const realFamilyId = familyResp?.data?.id;
  const { data: membersResp } = useGetFamilyMembers(realFamilyId);
  const deleteFamily = useDeleteFamily();
  const updateFamily = useUpdateFamily();

  const handleFamilyDataUpdated = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["familyMembers"] });
    queryClient.invalidateQueries({ queryKey: ["family"] });
  }, [queryClient]);

  useRealtimeEvent("foodscan:updated", handleFamilyDataUpdated);

  const userAge = useMemo(() => {
    const dob = profile?.date_of_birth;
    if (!dob) return null;
    const birth = new Date(dob);
    if (Number.isNaN(birth.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birth.getDate())
    ) {
      age--;
    }
    return age;
  }, [profile?.date_of_birth]);

  const isUnderAge = userAge !== null && userAge < 17;

  const openEditFamily = () => {
    if (!activeFamily) return;
    setEditName(activeFamily.name);
    setEditDesc(activeFamily.description);
    setShowEditModal(true);
  };

  const handleSaveFamily = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFamily || !editName.trim()) return;
    updateFamily.mutate(
      {
        id: activeFamily.id,
        name: editName.trim(),
        description: editDesc.trim(),
      },
      {
        onSuccess: () => setShowEditModal(false),
      }
    );
  };

  const handleConfirmDeleteFamily = () => {
    if (!activeFamily) return;
    deleteFamily.mutate(activeFamily.id, {
      onSuccess: () => {
        setShowDeleteConfirm(false);
        setSelectedMember(null);
      },
    });
  };

  // Map real backend data into the unified DisplayFamily shape
  const realFamily: DisplayFamily | null = useMemo(() => {
    const fam = familyResp?.data;
    if (!fam) return null;

    const rawMembers = Array.isArray(membersResp?.data)
      ? membersResp.data
      : Array.isArray(fam.members)
      ? fam.members
      : [];

    const DAY_SHORT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
    const toLocalDayKey = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate()
      ).padStart(2, "0")}`;
    const formatMealTimeLabel = (raw?: unknown) => {
      switch (String(raw ?? "").toUpperCase()) {
        case "BREAKFAST":
          return "Makan Pagi";
        case "LUNCH":
          return "Makan Siang";
        case "DINNER":
          return "Makan Malam";
        case "SNACK":
          return "Camilan";
        default:
          return "Makan";
      }
    };

    const today = new Date();
    const todayKey = toLocalDayKey(today);
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() - (6 - i));
      return {
        key: toLocalDayKey(d),
        day: DAY_SHORT[d.getDay()],
      };
    });

    const mappedMembers: DisplayMember[] = rawMembers.map(
      (raw: unknown, idx: number) => {
        const m = raw as Record<string, unknown>;
        const userObj = (m.User ?? m.user ?? {}) as Record<string, unknown>;
        const rawMeals = userObj.user_meals ?? userObj.UserMeals;
        const meals = Array.isArray(rawMeals)
          ? (rawMeals as Array<Record<string, unknown>>)
          : [];
        const rawScans = userObj.food_scans ?? userObj.FoodScans;
        const scans = Array.isArray(rawScans)
          ? (rawScans as Array<Record<string, unknown>>)
          : [];
        const profileObj = (userObj.profile ?? userObj.Profile) as
          | Record<string, unknown>
          | undefined;

        // Bucket calories by local YYYY-MM-DD for the 7-day chart
        const dailyKcalMap = new Map<string, number>();
        const todayMealItems: Array<{
          id: string;
          name: string;
          time: string;
          calories: number;
          protein: number;
          carbs: number;
          fat: number;
        }> = [];
        const seenDaySignatures = new Set<string>();

        for (const item of meals) {
          const rawDate = item.CreatedAt ?? item.created_at;
          const d = rawDate ? new Date(String(rawDate)) : null;
          const dayKey =
            d && !Number.isNaN(d.getTime()) ? toLocalDayKey(d) : todayKey;
          const kcal = Number(item.Calories ?? item.calories ?? 0);
          const foodName = String(
            item.FoodName ?? item.food_names ?? item.food_name ?? "Makanan"
          );
          dailyKcalMap.set(dayKey, (dailyKcalMap.get(dayKey) ?? 0) + kcal);
          seenDaySignatures.add(
            `${dayKey}|${foodName.trim().toLowerCase()}|${Math.round(kcal)}`
          );
          if (dayKey === todayKey) {
            todayMealItems.push({
              id: String(item.ID ?? item.id ?? todayMealItems.length),
              name: foodName,
              time: formatMealTimeLabel(item.Time ?? item.time),
              calories: Math.round(kcal),
              protein: Number(item.Protein ?? item.protein ?? 0),
              carbs: Number(item.Carbs ?? item.carbs ?? 0),
              fat: Number(item.Fat ?? item.fat ?? 0),
            });
          }
        }

        // Also include completed NutriScan results that were not manually duplicated as UserMeals
        for (const scan of scans) {
          const status = String(scan.Status ?? scan.status ?? "").toUpperCase();
          if (status && status !== "SUCCESS") continue;
          const res = (scan.result ?? scan.Result) as
            | Record<string, unknown>
            | undefined;
          if (!res) continue;
          const kcal = Number(res.calories_kcal ?? res.CaloriesKcal ?? 0);
          if (kcal <= 0) continue;

          const rawDate = scan.created_at ?? scan.CreatedAt;
          const d = rawDate ? new Date(String(rawDate)) : null;
          const dayKey =
            d && !Number.isNaN(d.getTime()) ? toLocalDayKey(d) : todayKey;
          const foodName = String(
            res.FoodName ?? res.food_name ?? "Hasil Scan Makanan"
          );
          const sig = `${dayKey}|${foodName.trim().toLowerCase()}|${Math.round(kcal)}`;
          if (seenDaySignatures.has(sig)) continue;
          seenDaySignatures.add(sig);

          dailyKcalMap.set(dayKey, (dailyKcalMap.get(dayKey) ?? 0) + kcal);
          if (dayKey === todayKey) {
            todayMealItems.push({
              id: `scan-${String(scan.ID ?? scan.id ?? todayMealItems.length)}`,
              name: foodName,
              time: "Hasil Scan",
              calories: Math.round(kcal),
              protein: Number(res.protein_g ?? res.ProteinG ?? 0),
              carbs: Number(res.carbs_g ?? res.CarbsG ?? 0),
              fat: Number(res.fat_g ?? res.FatG ?? 0),
            });
          }
        }

        const todayCalories = Math.round(
          todayMealItems.reduce((s, item) => s + item.calories, 0)
        );
        const protein = Math.round(
          todayMealItems.reduce((s, item) => s + item.protein, 0)
        );
        const carbs = Math.round(
          todayMealItems.reduce((s, item) => s + item.carbs, 0)
        );
        const fat = Math.round(
          todayMealItems.reduce((s, item) => s + item.fat, 0)
        );

        const roleRaw = String(m.Role ?? m.role ?? "MEMBER").toUpperCase();
        const roleLabel =
          roleRaw === "PARENT"
            ? "Orang Tua"
            : roleRaw === "CHILD"
            ? "Anak"
            : "Anggota";

        const memberName = String(
          userObj.FullName ?? userObj.full_name ?? "Anggota Keluarga"
        );
        const memberEmail = String(userObj.Email ?? userObj.email ?? "");
        const isCurrentUser = Boolean(
          (currentUser?.email && memberEmail === currentUser.email) ||
            (currentUser?.name && memberName === currentUser.name)
        );

        return {
          id: String(m.ID ?? m.id ?? idx),
          name: memberName,
          role: roleLabel,
          isCurrentUser,
          todayCalories,
          targetCalories: computeMemberTargetCalories(profileObj),
          protein,
          carbs,
          fat,
          weeklyCalories: last7Days.map((slot) => ({
            day: slot.day,
            kcal: Math.round(dailyKcalMap.get(slot.key) ?? 0),
          })),
          todayMeals: todayMealItems.map((item) => ({
            id: item.id,
            name: item.name,
            time: item.time,
            calories: item.calories,
          })),
        };
      }
    );

    return {
      id: fam.id,
      name: fam.name,
      description: fam.description || "Pantau keseimbangan gizi harian keluarga.",
      members: mappedMembers,
    };
  }, [familyResp, membersResp, currentUser?.email, currentUser?.name]);

  const activeFamily = realFamily;

  const familyTotals = useMemo(() => {
    if (!activeFamily || activeFamily.members.length === 0) {
      return { totalKcal: 0, avgKcal: 0, maxKcal: 2000 };
    }
    const totalKcal = activeFamily.members.reduce(
      (sum, m) => sum + m.todayCalories,
      0
    );
    const avgKcal = Math.round(totalKcal / activeFamily.members.length);
    const maxKcal = Math.max(
      ...activeFamily.members.map((m) =>
        Math.max(m.todayCalories, m.targetCalories)
      ),
      2000
    );
    return { totalKcal, avgKcal, maxKcal };
  }, [activeFamily]);

  return (
    <>
      <div className="space-y-6 pt-3">
        {/* HEADER + PREVIEW MODE & VIEW MODE CONTROLS */}
        <motion.div
          variants={fadeSlideUp}
          initial="initial"
          animate="animate"
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-4"
        >
          <div className="space-y-1">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141413]">
              Mode Keluarga
            </h1>
            <p className="text-sm sm:text-[15px] text-muted-foreground max-w-2xl leading-relaxed">
              Pantau asupan kalori dan keseimbangan nutrisi harian setiap
              anggota keluarga dari satu ringkasan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Grid / List View Switcher */}
            {activeFamily && (
              <div className="inline-flex items-center rounded-2xl bg-white border border-border p-1 shadow-xs">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-label="Tampilan grid"
                  className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                    viewMode === "grid"
                      ? "bg-[#FFE766] text-[#141413]"
                      : "text-muted-foreground hover:text-[#141413]"
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" strokeWidth={2.2} />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  aria-label="Tampilan list"
                  className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                    viewMode === "list"
                      ? "bg-[#FFE766] text-[#141413]"
                      : "text-muted-foreground hover:text-[#141413]"
                  }`}
                >
                  <List className="h-4 w-4" strokeWidth={2.2} />
                </button>
              </div>
            )}

            {activeFamily && (
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-2xl bg-[#FFE766] border border-[#F0D75A] shadow-xs hover:bg-[#F5D63D] px-4 text-sm font-extrabold text-[#141413] transition-colors cursor-pointer"
              >
                <Link2 className="h-4 w-4" strokeWidth={2.4} />
                Undang Anggota
              </button>
            )}
          </div>
        </motion.div>

        {/* LOADING STATE (fast, no retry hang) */}
        {loadingFamily || loadingProfile ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 h-56 rounded-3xl bg-white border border-border animate-pulse" />
            <div className="lg:col-span-8 h-56 rounded-3xl bg-white border border-border animate-pulse" />
          </div>
        ) : !activeFamily ? (
          /* CLEAN EMPTY STATE (compact, no giant min-h-screen gap) */
          <motion.section
            variants={fadeSlideUp}
            initial="initial"
            animate="animate"
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="rounded-3xl bg-white border border-border p-8 sm:p-12 shadow-[0_10px_30px_rgba(20,20,19,0.06)] flex flex-col items-center text-center max-w-2xl mx-auto mt-4"
          >
            <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-[#FFE766] border border-[#F0D75A] text-[#141413]">
              <HeartHandshake className="h-8 w-8" strokeWidth={2.2} />
            </div>
            <h2 className="text-2xl font-extrabold text-[#141413] tracking-tight">
              {isUnderAge ? "Gabung ke Grup Keluarga" : "Belum Ada Grup Keluarga"}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground max-w-md leading-relaxed">
              {isUnderAge
                ? "Pembuatan grup keluarga hanya tersedia untuk pengguna berusia 17 tahun ke atas. Masukkan kode atau link undangan dari orang tua untuk bergabung."
                : "Buat grup keluarga untuk mulai memantau kalori, keseimbangan makronutrisi, dan grafik makan harian anggota keluarga."}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {isUnderAge ? (
                <button
                  type="button"
                  onClick={() => router.push("/dashboard/parentalmode/join")}
                  className="inline-flex h-11 items-center gap-2 rounded-2xl bg-[#FFE766] border border-[#F0D75A] hover:bg-[#F5D63D] px-6 text-sm font-extrabold text-[#141413] transition-colors cursor-pointer"
                >
                  <Link2 className="h-4 w-4" strokeWidth={2.4} />
                  Gabung dengan Keluarga
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => router.push("/dashboard/parentalmode/add")}
                    className="inline-flex h-11 items-center gap-2 rounded-2xl bg-[#FFE766] border border-[#F0D75A] hover:bg-[#F5D63D] px-6 text-sm font-extrabold text-[#141413] transition-colors cursor-pointer"
                  >
                    <Plus className="h-4 w-4" strokeWidth={2.5} />
                    Buat Keluarga
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push("/dashboard/parentalmode/join")}
                    className="inline-flex h-11 items-center gap-2 rounded-2xl bg-white border border-border hover:bg-[#F6F6F3] px-5 text-sm font-bold text-[#141413] transition-colors cursor-pointer"
                  >
                    <Link2 className="h-4 w-4" strokeWidth={2.3} />
                    Gabung dengan Kode
                  </button>
                </>
              )}
            </div>
          </motion.section>
        ) : (
          <>
            {/* ===== TOP ROW: FAMILY OVERVIEW CARD + DAILY FAMILY CALORIE CHART ===== */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Family Profile Charcoal Card (4 cols) */}
              <motion.section
                variants={fadeSlideUp}
                initial="initial"
                animate="animate"
                transition={{ duration: 0.34, delay: 0.04, ease: "easeOut" }}
                className="lg:col-span-4 rounded-3xl bg-[#141413] text-white p-6 shadow-[0_10px_30px_rgba(20,20,19,0.14)] flex flex-col justify-between gap-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFE766] text-[#141413]">
                      <Users className="h-6 w-6" strokeWidth={2.3} />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-lg font-extrabold tracking-tight text-white truncate">
                        {activeFamily.name}
                      </h2>
                      <p className="text-xs text-[#FFE766] font-semibold">
                        {activeFamily.members.length} anggota terdaftar
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={openEditFamily}
                      aria-label="Edit keluarga"
                      title="Edit keluarga"
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white/85 hover:bg-[#FFE766] hover:text-[#141413] transition-colors cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDeleteConfirm(true)}
                      aria-label="Hapus keluarga"
                      title="Hapus keluarga"
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white/85 hover:bg-[#B91C1C] hover:text-white transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-white/75 leading-relaxed">
                  {activeFamily.description}
                </p>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/12">
                  <div>
                    <p className="text-xs text-white/60">Total Hari Ini</p>
                    <p className="mt-0.5 text-xl font-extrabold text-[#FFE766] tabular-nums">
                      {familyTotals.totalKcal.toLocaleString("id-ID")} kkal
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-white/60">Rata-rata Anggota</p>
                    <p className="mt-0.5 text-xl font-extrabold text-white tabular-nums">
                      {familyTotals.avgKcal.toLocaleString("id-ID")} kkal
                    </p>
                  </div>
                </div>
              </motion.section>

              {/* Daily Family Calorie Comparison Chart (8 cols) */}
              <motion.section
                variants={fadeSlideUp}
                initial="initial"
                animate="animate"
                transition={{ duration: 0.34, delay: 0.08, ease: "easeOut" }}
                className="lg:col-span-8 rounded-3xl bg-white border border-border p-6 shadow-[0_10px_30px_rgba(20,20,19,0.06)] flex flex-col justify-between gap-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#141413]">
                      Grafik Asupan Kalori Harian Keluarga
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {chartPeriod === "today"
                        ? "Perbandingan kalori hari ini terhadap target harian tiap anggota"
                        : "Total asupan 7 hari terakhir dibandingkan target harian tiap anggota"}
                    </p>
                  </div>
                  <div className="inline-flex items-center rounded-xl bg-[#F6F6F3] border border-border p-1">
                    <button
                      type="button"
                      onClick={() => setChartPeriod("today")}
                      className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
                        chartPeriod === "today"
                          ? "bg-[#FFE766] text-[#141413]"
                          : "text-muted-foreground hover:text-[#141413]"
                      }`}
                    >
                      Hari Ini
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartPeriod("7d")}
                      className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
                        chartPeriod === "7d"
                          ? "bg-[#FFE766] text-[#141413]"
                          : "text-muted-foreground hover:text-[#141413]"
                      }`}
                    >
                      7 Hari
                    </button>
                  </div>
                </div>

                {/* Horizontal Bar Chart per Member */}
                <div className="space-y-3.5">
                  {activeFamily.members.map((member) => {
                    const weekTotal = member.weeklyCalories.reduce(
                      (s, d) => s + d.kcal,
                      0
                    );
                    const displayKcal =
                      chartPeriod === "today"
                        ? member.todayCalories
                        : weekTotal;
                    const displayTarget =
                      chartPeriod === "today"
                        ? member.targetCalories
                        : member.targetCalories * 7;
                    const scaleMax =
                      chartPeriod === "today"
                        ? familyTotals.maxKcal
                        : Math.max(
                            ...activeFamily.members.map((m) =>
                              Math.max(
                                m.weeklyCalories.reduce((s, d) => s + d.kcal, 0),
                                m.targetCalories * 7
                              )
                            ),
                            14000
                          );
                    const pct = Math.min(
                      100,
                      Math.round((displayKcal / scaleMax) * 100)
                    );
                    const targetPct = Math.min(
                      100,
                      Math.round((displayTarget / scaleMax) * 100)
                    );
                    const reached = displayKcal >= displayTarget * 0.85;

                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => setSelectedMember(member)}
                        className="group w-full text-left space-y-1.5 cursor-pointer"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-extrabold text-[#141413] group-hover:underline">
                            {member.name}
                            {member.isCurrentUser && (
                              <span className="ml-1.5 font-bold text-[#9A7200]">
                                (Anda)
                              </span>
                            )}
                          </span>
                          <span className="font-bold text-muted-foreground tabular-nums">
                            <strong className="text-[#141413]">
                              {displayKcal.toLocaleString("id-ID")}
                            </strong>{" "}
                            / {displayTarget.toLocaleString("id-ID")} kkal
                          </span>
                        </div>

                        <div className="relative h-3 w-full rounded-full bg-[#F2F1EC] overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{
                              width: displayKcal > 0 ? `${Math.max(pct, 3)}%` : "0%",
                            }}
                            transition={{ duration: 0.45, ease: "easeOut" }}
                            className={`h-full rounded-full ${
                              member.isCurrentUser || reached
                                ? "bg-[#FFE766] border border-[#141413]/20"
                                : "bg-[#141413]"
                            }`}
                          />
                          {/* Target reference tick */}
                          <span
                            aria-hidden="true"
                            className="absolute top-0 bottom-0 w-0.5 bg-[#141413]/35"
                            style={{ left: `${targetPct}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.section>
            </div>

            {/* ===== MEMBER CARDS — SWITCHABLE GRID / LIST VIEW ===== */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-[#141413]">
                  Anggota Keluarga ({activeFamily.members.length})
                </h2>
                <p className="text-xs text-muted-foreground">
                  Klik kartu anggota untuk melihat grafik 7 hari & rincian makan
                </p>
              </div>

              <div
                className={
                  viewMode === "grid"
                    ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
                    : "flex flex-col gap-3.5"
                }
              >
                {activeFamily.members.map((member, idx) => {
                  const macro = getMacroPercent(
                    member.protein,
                    member.carbs,
                    member.fat
                  );
                  const maxWeek = Math.max(
                    ...member.weeklyCalories.map((d) => d.kcal),
                    1
                  );

                  if (viewMode === "list") {
                    return (
                      <motion.button
                        key={member.id}
                        type="button"
                        layout
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.24, delay: idx * 0.03 }}
                        onClick={() => setSelectedMember(member)}
                        className="group w-full rounded-3xl bg-white border border-border p-4 sm:p-5 shadow-[0_6px_20px_rgba(20,20,19,0.05)] hover:border-[#141413]/35 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-3.5 min-w-0 md:w-60 shrink-0">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFE766] border border-[#F0D75A] text-sm font-extrabold text-[#141413]">
                            {getInitials(member.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-base font-extrabold text-[#141413] truncate">
                              {member.name}
                              {member.isCurrentUser && (
                                <span className="ml-1.5 text-xs font-bold text-[#9A7200]">
                                  (Anda)
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {member.role} · {member.todayMeals.length} sesi
                              makan
                            </p>
                          </div>
                        </div>

                        {/* Inline 7-day mini sparkline bars */}
                        <div className="flex items-end gap-1.5 h-10 md:w-44 shrink-0">
                          {member.weeklyCalories.map((d, i) => {
                            const h = Math.max(
                              14,
                              Math.round((d.kcal / maxWeek) * 100)
                            );
                            const isLatest =
                              i === member.weeklyCalories.length - 1;
                            return (
                              <div
                                key={d.day}
                                className="flex-1 h-full flex items-end"
                                title={`${d.day}: ${d.kcal} kkal`}
                              >
                                <div
                                  className={`w-full rounded-t-md ${
                                    isLatest ? "bg-[#FFE766]" : "bg-[#141413]"
                                  }`}
                                  style={{ height: `${h}%` }}
                                />
                              </div>
                            );
                          })}
                        </div>

                        {/* Calories & Macros */}
                        <div className="flex items-center justify-between md:justify-end gap-6 flex-1">
                          <div className="text-left md:text-right">
                            <p className="text-lg font-extrabold text-[#141413] tabular-nums">
                              {member.todayCalories.toLocaleString("id-ID")}{" "}
                              kkal
                            </p>
                            <p className="text-xs text-muted-foreground tabular-nums">
                              Protein {member.protein}g · Karbo {member.carbs}g
                              · Lemak {member.fat}g
                            </p>
                          </div>

                          <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-[#141413] group-hover:translate-x-0.5 transition-all shrink-0" />
                        </div>
                      </motion.button>
                    );
                  }

                  /* GRID CARD MODE */
                  return (
                    <motion.button
                      key={member.id}
                      type="button"
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.26, delay: idx * 0.04 }}
                      whileHover={{ y: -3 }}
                      onClick={() => setSelectedMember(member)}
                      className="group rounded-3xl bg-white border border-border p-5 shadow-[0_8px_24px_rgba(20,20,19,0.05)] hover:border-[#141413]/35 transition-all flex flex-col gap-5 text-left cursor-pointer"
                    >
                      {/* Top Member Identity */}
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFE766] border border-[#F0D75A] text-sm font-extrabold text-[#141413]">
                            {getInitials(member.name)}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-base font-extrabold text-[#141413] truncate">
                              {member.name}
                              {member.isCurrentUser && (
                                <span className="ml-1.5 text-xs font-bold text-[#9A7200]">
                                  (Anda)
                                </span>
                              )}
                            </h3>
                            <p className="text-xs text-muted-foreground">
                              {member.role} · {member.todayMeals.length} sesi
                              makan
                            </p>
                          </div>
                        </div>

                        <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-[#141413] group-hover:translate-x-0.5 transition-all shrink-0" />
                      </div>

                      {/* Calories Headline */}
                      <div className="flex items-baseline justify-between">
                        <div>
                          <p className="text-xs font-semibold text-muted-foreground">
                            Asupan Hari Ini
                          </p>
                          <p className="text-2xl font-extrabold text-[#141413] tabular-nums">
                            {member.todayCalories.toLocaleString("id-ID")}{" "}
                            <span className="text-xs font-semibold text-muted-foreground">
                              kkal
                            </span>
                          </p>
                        </div>
                        <span className="text-xs font-bold text-muted-foreground tabular-nums">
                          Target {member.targetCalories}
                        </span>
                      </div>

                      {/* Mini 7-Day Daily Bar Chart */}
                      <div className="rounded-2xl bg-[#F6F6F3] p-3.5 space-y-2">
                        <div className="grid grid-cols-7 gap-1.5 items-end h-16">
                          {member.weeklyCalories.map((d, i) => {
                            const h = Math.max(
                              12,
                              Math.round((d.kcal / maxWeek) * 100)
                            );
                            const isLatest =
                              i === member.weeklyCalories.length - 1;
                            return (
                              <div
                                key={d.day}
                                className="flex flex-col items-center gap-1 h-full justify-end"
                              >
                                <div className="w-full flex-1 flex items-end justify-center">
                                  <div
                                    className={`w-full max-w-[18px] rounded-t-md ${
                                      isLatest
                                        ? "bg-[#FFE766] border border-[#141413]/20"
                                        : "bg-[#141413]"
                                    }`}
                                    style={{ height: `${h}%` }}
                                  />
                                </div>
                                <span className="text-[10px] font-bold text-muted-foreground">
                                  {d.day}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Macro Proportion Bar */}
                      <div className="space-y-2">
                        <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#ECECE8]">
                          <div
                            className="h-full bg-[#2563EB]"
                            style={{ width: `${macro.p}%` }}
                          />
                          <div
                            className="h-full bg-[#FFE766]"
                            style={{ width: `${macro.c}%` }}
                          />
                          <div
                            className="h-full bg-[#DC2626]"
                            style={{ width: `${macro.f}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground tabular-nums">
                          <span>Protein {member.protein}g</span>
                          <span>Karbo {member.carbs}g</span>
                          <span>Lemak {member.fat}g</span>
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </div>

      {/* ===== MEMBER DETAIL MODAL (7-Day Chart + Macros + Daily Meals) ===== */}
      <AnimatePresence>
        {selectedMember && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setSelectedMember(null)}
              className="absolute inset-0 bg-[#141413]/45 backdrop-blur-[1px]"
            />

            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="relative z-10 w-full max-w-xl max-h-[88vh] overflow-y-auto chat-scrollbar rounded-3xl bg-white border border-border p-6 shadow-2xl space-y-5"
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFE766] border border-[#F0D75A] text-sm font-extrabold text-[#141413]">
                    {getInitials(selectedMember.name)}
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold text-[#141413]">
                      {selectedMember.name}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {selectedMember.role} · Ringkasan Gizi Harian
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedMember(null)}
                  aria-label="Tutup detail"
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F6F6F3] hover:bg-[#ECECE8] text-[#141413] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Calories Banner + 3 Macros */}
              <div className="space-y-3">
                <div className="rounded-2xl bg-[#141413] text-white p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#FFE766]">
                      Total Kalori Hari Ini
                    </p>
                    <p className="mt-0.5 text-2xl font-extrabold tabular-nums">
                      {selectedMember.todayCalories.toLocaleString("id-ID")}{" "}
                      <span className="text-xs font-semibold text-white/70">
                        / {selectedMember.targetCalories} kkal
                      </span>
                    </p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFE766] text-[#141413]">
                    <Flame className="h-5 w-5" strokeWidth={2.3} />
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-2xl bg-[#F6F6F3] p-3">
                    <p className="text-xs font-semibold text-muted-foreground">
                      Protein
                    </p>
                    <p className="mt-0.5 text-lg font-extrabold text-[#141413] tabular-nums">
                      {selectedMember.protein} g
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#F6F6F3] p-3">
                    <p className="text-xs font-semibold text-muted-foreground">
                      Karbohidrat
                    </p>
                    <p className="mt-0.5 text-lg font-extrabold text-[#141413] tabular-nums">
                      {selectedMember.carbs} g
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#F6F6F3] p-3">
                    <p className="text-xs font-semibold text-muted-foreground">
                      Lemak
                    </p>
                    <p className="mt-0.5 text-lg font-extrabold text-[#141413] tabular-nums">
                      {selectedMember.fat} g
                    </p>
                  </div>
                </div>
              </div>

              {/* 7-Day Calorie Trend Chart */}
              <div className="rounded-2xl border border-border p-4 space-y-3">
                <h3 className="text-sm font-extrabold text-[#141413]">
                  Grafik Kalori 7 Hari Terakhir
                </h3>
                <div className="grid grid-cols-7 gap-2 items-end h-32 pt-2">
                  {(() => {
                    const maxVal = Math.max(
                      ...selectedMember.weeklyCalories.map((d) => d.kcal),
                      1
                    );
                    return selectedMember.weeklyCalories.map((d, i) => {
                      const h = Math.max(12, Math.round((d.kcal / maxVal) * 100));
                      const isToday =
                        i === selectedMember.weeklyCalories.length - 1;
                      return (
                        <div
                          key={d.day}
                          className="flex flex-col items-center gap-1.5 h-full justify-end"
                        >
                          <span className="text-[10px] font-bold text-muted-foreground tabular-nums">
                            {d.kcal}
                          </span>
                          <div className="w-full flex-1 flex items-end justify-center">
                            <div
                              className={`w-full max-w-[26px] rounded-t-xl ${
                                isToday
                                  ? "bg-[#FFE766] border border-[#141413]/20"
                                  : "bg-[#141413]"
                              }`}
                              style={{ height: `${h}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold text-[#141413]">
                            {d.day}
                          </span>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>

              {/* Today's Meals */}
              <div className="space-y-2.5">
                <h3 className="text-sm font-extrabold text-[#141413]">
                  Catatan Makan Hari Ini
                </h3>
                {selectedMember.todayMeals.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Belum ada catatan makan hari ini.
                  </p>
                ) : (
                  <div className="divide-y divide-border/70 rounded-2xl border border-border px-4">
                    {selectedMember.todayMeals.map((meal) => (
                      <div
                        key={meal.id}
                        className="flex items-center justify-between py-3 text-sm"
                      >
                        <div>
                          <p className="font-bold text-[#141413]">{meal.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {meal.time}
                          </p>
                        </div>
                        <span className="font-extrabold text-[#141413] tabular-nums">
                          {meal.calories} kkal
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ===== INVITE MEMBER MODAL (ROLE-BASED LINK & FONNTE WA) ===== */}
      <InviteMemberModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        familyId={realFamilyId}
        familyName={activeFamily?.name || "Keluarga NutriOne"}
        isMock={false}
      />

      {/* ===== EDIT FAMILY MODAL ===== */}
      <AnimatePresence>
        {showEditModal && activeFamily && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowEditModal(false)}
              className="absolute inset-0 bg-[#141413]/50 backdrop-blur-[1px]"
            />
            <motion.form
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              onSubmit={handleSaveFamily}
              className="relative z-10 w-full max-w-md rounded-3xl bg-white border border-border p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-[#141413]">
                  Edit Data Keluarga
                </h2>
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  aria-label="Tutup edit keluarga"
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F6F6F3] hover:bg-[#ECECE8] text-[#141413] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-extrabold text-[#141413]">
                    Nama Keluarga
                  </label>
                  <input
                    type="text"
                    maxLength={25}
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="h-11 w-full rounded-2xl border border-border bg-[#F6F6F3] px-4 text-sm font-semibold text-[#141413] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#141413]/20"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-extrabold text-[#141413]">
                    Deskripsi
                  </label>
                  <textarea
                    rows={3}
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    className="w-full rounded-2xl border border-border bg-[#F6F6F3] p-3.5 text-sm text-[#141413] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#141413]/20 resize-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="inline-flex h-10 items-center rounded-2xl bg-[#F6F6F3] hover:bg-[#ECECE8] px-4 text-xs font-bold text-[#141413] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={updateFamily.isPending || !editName.trim()}
                  className="inline-flex h-10 items-center gap-1.5 rounded-2xl bg-[#FFE766] border border-[#F0D75A] hover:bg-[#F5D63D] px-5 text-xs font-extrabold text-[#141413] disabled:opacity-60 cursor-pointer"
                >
                  {updateFamily.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                  )}
                  Simpan
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* ===== DELETE FAMILY CONFIRM MODAL ===== */}
      <AnimatePresence>
        {showDeleteConfirm && activeFamily && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteConfirm(false)}
              className="absolute inset-0 bg-[#141413]/50 backdrop-blur-[1px]"
            />
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              className="relative z-10 w-full max-w-sm rounded-3xl bg-white border border-border p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FEF2F2] border border-[#B91C1C]/20 text-[#B91C1C]">
                  <Trash2 className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-[#141413]">
                    Hapus Grup Keluarga?
                  </h2>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    Grup <strong>{activeFamily.name}</strong> dan seluruh daftar
                    anggota di dalamnya akan dihapus permanen.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="inline-flex h-10 items-center rounded-2xl bg-[#F6F6F3] hover:bg-[#ECECE8] px-4 text-xs font-bold text-[#141413] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={deleteFamily.isPending}
                  onClick={handleConfirmDeleteFamily}
                  className="inline-flex h-10 items-center gap-1.5 rounded-2xl bg-[#B91C1C] hover:bg-[#991B1B] px-5 text-xs font-extrabold text-white disabled:opacity-60 cursor-pointer"
                >
                  {deleteFamily.isPending && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  Ya, Hapus
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
