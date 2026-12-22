"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useStore } from "@tanstack/react-store";
import { AnimatePresence, motion } from "motion/react";
import {
  Camera,
  Check,
  ChevronDown,
  Loader2,
  Sparkles,
  Sun,
  Moon,
  Monitor,
  Activity,
  HeartHandshake,
  MessageSquareText,
  LogOut,
  CheckCircle2,
  ArrowUpRight,
  ChevronRight,
  UserRound,
  Palette,
  Bell,
} from "lucide-react";
import toast from "react-hot-toast";

import { userStore } from "@/common/lib/store";
import { useProfile } from "@/hooks/useProfile";
import { useGetFamily } from "@/hooks/useFamily";
import { authService } from "@/services/AuthService";
import { aiChatService } from "@/services/AiChatService";
import {
  AIFocusPref,
  AITonePref,
  profileService,
  ThemePref,
  UserSettingsDto,
} from "@/services/ProfileService";
import { ProfileModel } from "@/common/model/profile";
import { UpdateProfileDto } from "@/common/dto/profileDto";
import { LogoutConfirmModal } from "@/components/ui/LogoutConfirmModal";

const DEFAULT_SETTINGS: UserSettingsDto = {
  theme: "light",
  reduce_motion: false,
  notif_daily_scan_wa: true,
  notif_daily_summary: true,
  notif_doctor_reply: true,
  ai_tone: "ramah",
  ai_focus: "seimbang",
  ai_include_sources: true,
  ai_use_health_context: true,
};

const SETTINGS_STORAGE_KEY = "nutrione_account_settings_v1";

const ACTIVITY_OPTIONS = [
  { value: "SEDENTARY", label: "Sangat Ringan (Minim olahraga)" },
  { value: "LIGHT", label: "Ringan (1–3x seminggu)" },
  { value: "MODERATE", label: "Sedang (3–5x seminggu)" },
  { value: "ACTIVE", label: "Aktif (6–7x seminggu)" },
  { value: "VERY_ACTIVE", label: "Sangat Aktif (Latihan intens)" },
];

function getInitials(name?: string): string {
  const parts = (name || "U").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function calcBMI(heightCm: number, weightKg: number) {
  if (!heightCm || !weightKg || heightCm <= 0 || weightKg <= 0) return null;
  const h = heightCm / 100;
  const bmi = Number((weightKg / (h * h)).toFixed(1));
  let label = "Ideal";
  if (bmi < 18.5) label = "Kurus";
  else if (bmi >= 25 && bmi < 30) label = "Berlebih";
  else if (bmi >= 30) label = "Obesitas";
  return { bmi, label };
}

function applyPreferencesToDOM(theme: ThemePref, reduceMotion: boolean) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (theme === "dark") {
    root.classList.add("dark");
  } else if (theme === "light") {
    root.classList.remove("dark");
  } else {
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches;
    root.classList.toggle("dark", prefersDark);
  }
  root.classList.toggle("reduce-motion", Boolean(reduceMotion));
}

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`group relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
        checked
          ? "bg-[#141413] border-[#141413] dark:bg-[#2F2F38] dark:border-[#FFE766]/50"
          : "bg-[#E2E2DC] border-transparent dark:bg-[#3A3A44]"
      }`}
    >
      <span
        className={`inline-block h-4.5 w-4.5 transform rounded-full transition-all duration-200 ${
          checked
            ? "translate-x-5.5 bg-[#FFE766] shadow-[0_0_8px_rgba(255,231,102,0.45)] group-hover:scale-110"
            : "translate-x-1 bg-white dark:bg-[#B2B1AA] shadow-xs group-hover:scale-105"
        }`}
      />
    </button>
  );
}

const fadeSlideUp = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
};

export default function ProfilePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useStore(userStore);
  const { useCurrentProfile, updateProfile, uploadAvatar } = useProfile();
  const { data: profile, isLoading } = useCurrentProfile();
  const { data: familyResp } = useGetFamily();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [activityOpen, setActivityOpen] = useState(false);
  const [openingGree, setOpeningGree] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [mobileOpenTab, setMobileOpenTab] = useState<
    "profile" | "display" | "ai" | "notif" | null
  >(null);
  const [settings, setSettings] = useState<UserSettingsDto>(DEFAULT_SETTINGS);

  const toggleMobileTab = (tab: "profile" | "display" | "ai" | "notif") => {
    setMobileOpenTab((prev) => (prev === tab ? null : tab));
  };

  const [initialProfile, setInitialProfile] = useState({
    date_of_birth: "",
    height_cm: 0,
    weight_kg: 0,
    activity_level: "",
  });
  const [formData, setFormData] = useState(initialProfile);

  // Fetch persisted settings from backend
  const { data: settingsResp } = useQuery({
    queryKey: ["user-settings"],
    queryFn: () => profileService.getSettings(),
    retry: false,
    staleTime: 30_000,
  });

  const saveSettingsMutation = useMutation({
    mutationFn: (patch: Partial<UserSettingsDto>) =>
      profileService.updateSettings(patch),
    onSuccess: (res) => {
      if (res?.data) {
        queryClient.setQueryData(["user-settings"], res);
      }
    },
    onError: () => {
      toast.error("Gagal menyimpan pengaturan ke server", {
        id: "settings-error",
      });
    },
  });

  // Sync backend settings into local state, localStorage, and DOM
  useEffect(() => {
    const serverSettings = settingsResp?.data;
    if (!serverSettings) return;
    const merged: UserSettingsDto = { ...DEFAULT_SETTINGS, ...serverSettings };
    setSettings(merged);
    applyPreferencesToDOM(merged.theme, merged.reduce_motion);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // ignore storage errors
    }
  }, [settingsResp]);

  const updateSetting = <K extends keyof UserSettingsDto>(
    key: K,
    value: UserSettingsDto[K],
    toastMsg?: string
  ) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: value };
      applyPreferencesToDOM(next.theme, next.reduce_motion);
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });

    saveSettingsMutation.mutate({ [key]: value } as Partial<UserSettingsDto>);
    if (toastMsg) {
      toast.success(toastMsg, { id: `setting-${String(key)}` });
    }
  };

  useEffect(() => {
    if (!profile) return;
    const data = profile as ProfileModel;
    const next = {
      date_of_birth: data.date_of_birth ? data.date_of_birth.split("T")[0] : "",
      height_cm: data.height_cm ?? 0,
      weight_kg: data.weight_kg ?? 0,
      activity_level: data.activity_level ?? "",
    };
    setInitialProfile(next);
    setFormData(next);
  }, [profile]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setActivityOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const isDirty = useMemo(
    () =>
      formData.date_of_birth !== initialProfile.date_of_birth ||
      formData.height_cm !== initialProfile.height_cm ||
      formData.weight_kg !== initialProfile.weight_kg ||
      formData.activity_level !== initialProfile.activity_level,
    [formData, initialProfile]
  );

  const bmiInfo = useMemo(
    () => calcBMI(formData.height_cm, formData.weight_kg),
    [formData.height_cm, formData.weight_kg]
  );

  const selectedActivityLabel =
    ACTIVITY_OPTIONS.find((o) => o.value === formData.activity_level)?.label ||
    formData.activity_level ||
    "Pilih tingkat aktivitas";

  const avatarSrc = (profile as ProfileModel | undefined)?.avatar;
  const displayName = user?.name || "Pengguna NutriOne";
  const hasFamily = Boolean(familyResp?.data?.id);

  const profileCompleteness = useMemo(() => {
    let filled = 0;
    if (formData.date_of_birth) filled++;
    if (formData.height_cm > 0) filled++;
    if (formData.weight_kg > 0) filled++;
    if (formData.activity_level) filled++;
    return Math.round((filled / 4) * 100);
  }, [formData]);

  const activeNotifCount = useMemo(() => {
    let c = 0;
    if (settings.notif_daily_scan_wa) c++;
    if (settings.notif_daily_summary) c++;
    if (settings.notif_doctor_reply) c++;
    return c;
  }, [settings]);

  const themeLabel =
    settings.theme === "dark"
      ? "Gelap"
      : settings.theme === "system"
      ? "Sistem"
      : "Terang";

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    uploadAvatar.mutate({ avatar: file });
    e.target.value = "";
  };

  const handleDiscard = () => {
    setFormData(initialProfile);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const dto: UpdateProfileDto = {
      ...(formData.date_of_birth
        ? { date_of_birth: new Date(formData.date_of_birth).toISOString() }
        : {}),
      ...(formData.height_cm > 0 ? { height_cm: formData.height_cm } : {}),
      ...(formData.weight_kg > 0 ? { weight_kg: formData.weight_kg } : {}),
      ...(formData.activity_level
        ? { activity_level: formData.activity_level }
        : {}),
    };
    await updateProfile.mutateAsync(dto);
    setInitialProfile(formData);
  };

  // Fetch or create user's AI Chat session ID, then navigate directly into that session
  const handleOpenGreeSession = async () => {
    try {
      setOpeningGree(true);
      const res = await aiChatService.GetOrCreateSession();
      const raw = res?.data as unknown as Record<string, unknown> | undefined;
      const sessionId = String(raw?.ID ?? raw?.id ?? "");
      if (sessionId) {
        router.push(
          `/dashboard/healtassistent?chatId=${encodeURIComponent(sessionId)}`
        );
      } else {
        router.push("/dashboard/healtassistent");
      }
    } catch {
      toast.error("Gagal membuka sesi Asisten Gree");
      router.push("/dashboard/healtassistent");
    } finally {
      setOpeningGree(false);
    }
  };

  const handleConfirmLogout = async () => {
    setConfirmLogoutOpen(false);
    await authService.logout();
    router.replace("/auth/login");
  };

  if (isLoading) {
    return (
      <div className="space-y-6 pt-3">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-80 rounded-3xl bg-white border border-border animate-pulse" />
          <div className="lg:col-span-4 space-y-6">
            <div className="h-44 rounded-3xl bg-white border border-border animate-pulse" />
            <div className="h-32 rounded-3xl bg-white border border-border animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Shared hidden avatar input for both mobile & desktop */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={handleAvatarChange}
      />

      {/* ===================================================================
          MOBILE VIEW (< md) — Compact Card + 2-Col Tiles + Single-Open Accordion Tabs
         =================================================================== */}
      <div className="md:hidden space-y-3.5 pt-1 pb-6">
        {/* Top Identity & BMI Card */}
        <motion.section
          variants={fadeSlideUp}
          initial="initial"
          animate="animate"
          transition={{ duration: 0.25 }}
          className="rounded-3xl bg-white border border-border shadow-[0_6px_20px_rgba(20,20,19,0.06)] overflow-hidden"
        >
          <div className="p-4 flex items-center gap-3.5">
            <div className="relative shrink-0">
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt={displayName}
                  className="h-14 w-14 rounded-full object-cover border-2 border-[#FFE766]"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FFE766] border border-[#F0D75A] text-lg font-extrabold text-[#141413]">
                  {getInitials(displayName)}
                </div>
              )}

              <button
                type="button"
                disabled={uploadAvatar.isPending}
                onClick={() => fileInputRef.current?.click()}
                aria-label="Ubah foto profil"
                className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#141413] text-[#FFE766] ring-2 ring-white cursor-pointer"
              >
                {uploadAvatar.isPending ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Camera className="h-3 w-3" strokeWidth={2.2} />
                )}
              </button>
            </div>

            <div className="min-w-0 flex-1">
              <h1 className="text-base font-extrabold text-[#141413] truncate">
                {displayName}
              </h1>
              <p className="text-xs text-muted-foreground truncate">
                {user?.email || "user@nutrione.app"}
              </p>
              <button
                type="button"
                disabled={openingGree}
                onClick={handleOpenGreeSession}
                className="mt-1 inline-flex items-center gap-1 text-xs font-extrabold text-[#141413] cursor-pointer"
              >
                <Sparkles className="h-3 w-3 text-[#C99700]" />
                <span>{openingGree ? "Membuka sesi..." : "Tanya Asisten Gree"}</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="border-t border-border/70 px-4 py-3 flex items-center justify-between gap-3 bg-[#F6F6F3]/60">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FFE766] text-[#141413]">
                <Sparkles className="h-3.5 w-3.5" strokeWidth={2.3} />
              </span>
              <span className="text-xs font-extrabold text-[#141413] truncate">
                Status Kesehatan
              </span>
            </div>
            <span className="shrink-0 rounded-full bg-[#141413] text-[#FFE766] px-3 py-1 text-[11px] font-extrabold tabular-nums">
              {bmiInfo ? `BMI ${bmiInfo.bmi} · ${bmiInfo.label}` : "Belum diatur"}
            </span>
          </div>
        </motion.section>

        {/* 2-Column Quick Shortcut Tiles (Strava | Mode Keluarga) */}
        <div className="grid grid-cols-2 gap-3">
          <Link
            href="/dashboard/strava"
            className="group rounded-2xl bg-white border border-border p-4 shadow-xs flex flex-col items-center justify-center gap-2 text-center hover:bg-[#F6F6F3] transition-colors"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FC4C02]/12 text-[#FC4C02] transition-transform duration-200 group-hover:scale-110">
              <Activity className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <span className="text-xs font-extrabold text-[#141413]">
              Aktivitas Strava
            </span>
          </Link>

          <Link
            href="/dashboard/parentalmode"
            className="group rounded-2xl bg-white border border-border p-4 shadow-xs flex flex-col items-center justify-center gap-2 text-center hover:bg-[#F6F6F3] transition-colors"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FFE766] text-[#141413] transition-transform duration-200 group-hover:scale-110">
              <HeartHandshake className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <span className="text-xs font-extrabold text-[#141413]">
              Mode Keluarga
            </span>
          </Link>
        </div>

        {/* Single-Open Settings Accordion Tabs (Max 1 open at a time) */}
        <div className="space-y-2.5">
          {/* TAB 1: Data Fisik & Profil */}
          <div className="rounded-2xl bg-white border border-border shadow-xs overflow-hidden">
            <button
              type="button"
              onClick={() => toggleMobileTab("profile")}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <UserRound className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="text-sm font-extrabold text-[#141413] truncate">
                  Data Fisik & Profil
                </span>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-200 ${
                  mobileOpenTab === "profile" ? "rotate-180 text-[#141413]" : ""
                }`}
              />
            </button>

            <AnimatePresence initial={false}>
              {mobileOpenTab === "profile" && (
                <motion.form
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={handleSave}
                  className="overflow-hidden border-t border-border/70"
                >
                  <div className="p-4 space-y-3.5">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-bold text-muted-foreground">
                        Tanggal Lahir
                      </label>
                      <input
                        type="date"
                        value={formData.date_of_birth}
                        onChange={(e) =>
                          setFormData((p) => ({
                            ...p,
                            date_of_birth: e.target.value,
                          }))
                        }
                        className="h-10 w-full rounded-xl border border-border bg-[#F6F6F3] px-3 text-xs font-semibold text-[#141413]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="block text-[11px] font-bold text-muted-foreground">
                          Tinggi (cm)
                        </label>
                        <input
                          type="number"
                          min={50}
                          max={250}
                          value={formData.height_cm || ""}
                          onChange={(e) =>
                            setFormData((p) => ({
                              ...p,
                              height_cm: Number(e.target.value) || 0,
                            }))
                          }
                          className="h-10 w-full rounded-xl border border-border bg-[#F6F6F3] px-3 text-xs font-semibold text-[#141413]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[11px] font-bold text-muted-foreground">
                          Berat (kg)
                        </label>
                        <input
                          type="number"
                          min={20}
                          max={300}
                          value={formData.weight_kg || ""}
                          onChange={(e) =>
                            setFormData((p) => ({
                              ...p,
                              weight_kg: Number(e.target.value) || 0,
                            }))
                          }
                          className="h-10 w-full rounded-xl border border-border bg-[#F6F6F3] px-3 text-xs font-semibold text-[#141413]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-bold text-muted-foreground">
                        Tingkat Aktivitas
                      </label>
                      <div className="space-y-1">
                        {ACTIVITY_OPTIONS.map((opt) => {
                          const active = formData.activity_level === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() =>
                                setFormData((p) => ({
                                  ...p,
                                  activity_level: opt.value,
                                }))
                              }
                              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-bold transition-colors cursor-pointer ${
                                active
                                  ? "bg-[#FFE766] text-[#141413]"
                                  : "bg-[#F6F6F3] text-[#141413]"
                              }`}
                            >
                              <span className="truncate">{opt.label}</span>
                              {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        disabled={!isDirty}
                        onClick={handleDiscard}
                        className="h-9 rounded-full px-3.5 text-xs font-bold text-muted-foreground disabled:opacity-40 cursor-pointer"
                      >
                        Batalkan
                      </button>
                      <button
                        type="submit"
                        disabled={!isDirty || updateProfile.isPending}
                        className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-extrabold cursor-pointer ${
                          isDirty
                            ? "bg-[#FFE766] text-[#141413]"
                            : "bg-[#E7E7E2] text-[#7A7A74]"
                        }`}
                      >
                        {updateProfile.isPending && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        Simpan
                      </button>
                    </div>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </div>

          {/* TAB 2: Tampilan & Tema */}
          <div className="rounded-2xl bg-white border border-border shadow-xs overflow-hidden">
            <button
              type="button"
              onClick={() => toggleMobileTab("display")}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Palette className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="text-sm font-extrabold text-[#141413] truncate">
                  Tampilan & Tema
                </span>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-200 ${
                  mobileOpenTab === "display" ? "rotate-180 text-[#141413]" : ""
                }`}
              />
            </button>

            <AnimatePresence initial={false}>
              {mobileOpenTab === "display" && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden border-t border-border/70"
                >
                  <div className="p-4 space-y-4">
                    <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#F6F6F3] border border-border p-1">
                      {(
                        [
                          { key: "light", label: "Terang", Icon: Sun },
                          { key: "dark", label: "Gelap", Icon: Moon },
                          { key: "system", label: "Sistem", Icon: Monitor },
                        ] as {
                          key: ThemePref;
                          label: string;
                          Icon: React.ComponentType<{ className?: string }>;
                        }[]
                      ).map(({ key, label, Icon }) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() =>
                            updateSetting("theme", key, `Tema diubah ke ${label}`)
                          }
                          className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors cursor-pointer ${
                            settings.theme === key
                              ? "bg-[#FFE766] text-[#141413]"
                              : "text-muted-foreground"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          {label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-extrabold text-[#141413]">
                          Kurangi Animasi
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Minimalkan efek transisi halaman
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={settings.reduce_motion}
                        onChange={(v) => updateSetting("reduce_motion", v)}
                        label="Kurangi animasi"
                      />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* TAB 3: Pengaturan AI Gree */}
          <div className="rounded-2xl bg-white border border-border shadow-xs overflow-hidden">
            <button
              type="button"
              onClick={() => toggleMobileTab("ai")}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Sparkles className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="text-sm font-extrabold text-[#141413] truncate">
                  Pengaturan AI Gree
                </span>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-200 ${
                  mobileOpenTab === "ai" ? "rotate-180 text-[#141413]" : ""
                }`}
              />
            </button>

            <AnimatePresence initial={false}>
              {mobileOpenTab === "ai" && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden border-t border-border/70"
                >
                  <div className="p-4 space-y-4">
                    <div className="space-y-1.5">
                      <p className="text-xs font-extrabold text-[#141413]">
                        Gaya Jawaban AI
                      </p>
                      <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#F6F6F3] p-1 border border-border">
                        {(
                          [
                            { key: "ringkas", label: "Ringkas" },
                            { key: "ramah", label: "Ramah" },
                            { key: "detail", label: "Detail" },
                          ] as { key: AITonePref; label: string }[]
                        ).map((opt) => (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => updateSetting("ai_tone", opt.key)}
                            className={`rounded-xl py-1.5 text-xs font-bold cursor-pointer ${
                              settings.ai_tone === opt.key
                                ? "bg-[#141413] text-white"
                                : "text-muted-foreground"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-xs font-extrabold text-[#141413]">
                        Fokus Rekomendasi Gizi
                      </p>
                      <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#F6F6F3] p-1 border border-border">
                        {(
                          [
                            { key: "seimbang", label: "Seimbang" },
                            { key: "turun_bb", label: "Turun BB" },
                            { key: "massa_otot", label: "Otot" },
                          ] as { key: AIFocusPref; label: string }[]
                        ).map((opt) => (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => updateSetting("ai_focus", opt.key)}
                            className={`rounded-xl py-1.5 text-xs font-bold cursor-pointer ${
                              settings.ai_focus === opt.key
                                ? "bg-[#FFE766] text-[#141413]"
                                : "text-muted-foreground"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-extrabold text-[#141413]">
                          Sertakan Referensi Medis
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Tampilkan sumber bacaan AI
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={settings.ai_include_sources}
                        onChange={(v) => updateSetting("ai_include_sources", v)}
                        label="Sertakan Referensi Medis"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-extrabold text-[#141413]">
                          Konteks Data Fisik
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Gunakan BMI & profil fisikmu
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={settings.ai_use_health_context}
                        onChange={(v) => updateSetting("ai_use_health_context", v)}
                        label="Konteks Data Fisik"
                      />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* TAB 4: Notifikasi & Pengingat */}
          <div className="rounded-2xl bg-white border border-border shadow-xs overflow-hidden">
            <button
              type="button"
              onClick={() => toggleMobileTab("notif")}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Bell className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="text-sm font-extrabold text-[#141413] truncate">
                  Notifikasi & Pengingat
                </span>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-200 ${
                  mobileOpenTab === "notif" ? "rotate-180 text-[#141413]" : ""
                }`}
              />
            </button>

            <AnimatePresence initial={false}>
              {mobileOpenTab === "notif" && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden border-t border-border/70"
                >
                  <div className="p-4 space-y-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-extrabold text-[#141413]">
                          Pengingat Scan WhatsApp
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Pengingat otomatis harian
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={settings.notif_daily_scan_wa}
                        onChange={(v) => updateSetting("notif_daily_scan_wa", v)}
                        label="Pengingat Scan WhatsApp"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-extrabold text-[#141413]">
                          Ringkasan Kalori Harian
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Update skor kesehatan otomatis
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={settings.notif_daily_summary}
                        onChange={(v) => updateSetting("notif_daily_summary", v)}
                        label="Ringkasan Kalori Harian"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-extrabold text-[#141413]">
                          Balasan Konsultasi Dokter
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Notifikasi realtime balasan dokter
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={settings.notif_doctor_reply}
                        onChange={(v) => updateSetting("notif_doctor_reply", v)}
                        label="Balasan Konsultasi Dokter"
                      />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Logout Row */}
        <button
          type="button"
          onClick={() => setConfirmLogoutOpen(true)}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-[#B91C1C]/25 bg-[#FEF2F2]/60 hover:bg-[#FEF2F2] text-xs font-extrabold text-[#B91C1C] transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          Keluar dari Akun
        </button>
      </div>

      {/* ===================================================================
          DESKTOP / TABLET VIEW (md+) — Bento Account & Settings Layout
         =================================================================== */}
      <div className="hidden md:block space-y-6 pt-2">
      {/* PAGE TITLE */}
      <motion.div
        variants={fadeSlideUp}
        initial="initial"
        animate="animate"
        transition={{ duration: 0.28, ease: "easeOut" }}
        className="space-y-1"
      >
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141413]">
          Akun & Pengaturan
        </h1>
        <p className="text-sm text-muted-foreground">
          Kelola identitas akun, data fisik, tampilan tema, notifikasi, dan
          preferensi AI NutriOne.
        </p>
      </motion.div>

      {/* ===== TOP ROW: ACCOUNT FORM (8 cols) + RIGHT STACK (4 cols) ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* LEFT (8 cols): MAIN ACCOUNT & PHYSICAL DATA CARD */}
        <motion.form
          variants={fadeSlideUp}
          initial="initial"
          animate="animate"
          transition={{ duration: 0.3, delay: 0.04, ease: "easeOut" }}
          onSubmit={handleSave}
          className="lg:col-span-8 rounded-3xl bg-white border border-border p-6 sm:p-7 shadow-[0_10px_30px_rgba(20,20,19,0.06)] flex flex-col justify-between gap-6"
        >
          <div className="space-y-6">
            {/* Identity Header Row */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <div className="relative shrink-0">
                  {avatarSrc ? (
                    <img
                      src={avatarSrc}
                      alt={displayName}
                      className="h-16 w-16 rounded-full object-cover border-2 border-[#FFE766]"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#FFE766] border border-[#F0D75A] text-xl font-extrabold text-[#141413]">
                      {getInitials(displayName)}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={uploadAvatar.isPending}
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Ubah foto profil"
                    className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#141413] text-[#FFE766] ring-2 ring-white hover:bg-[#2A2A28] transition-colors cursor-pointer"
                  >
                    {uploadAvatar.isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Camera className="h-3.5 w-3.5" strokeWidth={2.2} />
                    )}
                  </button>
                </div>

                <div className="min-w-0">
                  <h2 className="text-lg font-extrabold text-[#141413] truncate">
                    {displayName}
                  </h2>
                  <p className="text-xs text-muted-foreground truncate">
                    {user?.email || "user@nutrione.app"}
                  </p>
                </div>
              </div>

              <div className="rounded-full bg-[#141413] text-[#FFE766] px-3.5 py-1.5 text-xs font-extrabold tabular-nums">
                {bmiInfo
                  ? `BMI ${bmiInfo.bmi} · ${bmiInfo.label}`
                  : "Akun NutriOne"}
              </div>
            </div>

            {/* Form Fields Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-muted-foreground">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={displayName}
                  disabled
                  className="h-11 w-full rounded-2xl border border-border bg-[#F6F6F3] px-4 text-sm font-semibold text-[#141413]/75 cursor-not-allowed"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-muted-foreground">
                  Email
                </label>
                <input
                  type="email"
                  value={user?.email || ""}
                  disabled
                  className="h-11 w-full rounded-2xl border border-border bg-[#F6F6F3] px-4 text-sm font-semibold text-[#141413]/75 cursor-not-allowed"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="acc-dob"
                  className="block text-xs font-bold text-muted-foreground"
                >
                  Tanggal Lahir
                </label>
                <input
                  id="acc-dob"
                  type="date"
                  value={formData.date_of_birth}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, date_of_birth: e.target.value }))
                  }
                  className="h-11 w-full rounded-2xl border border-border bg-white px-4 text-sm font-semibold text-[#141413] focus:outline-none focus:ring-2 focus:ring-[#141413]/20"
                />
              </div>

              {/* Custom Themed Activity Level Dropdown */}
              <div className="space-y-1.5 relative" ref={dropdownRef}>
                <label className="block text-xs font-bold text-muted-foreground">
                  Tingkat Aktivitas
                </label>
                <button
                  type="button"
                  onClick={() => setActivityOpen((v) => !v)}
                  className={`flex h-11 w-full items-center justify-between rounded-2xl border px-4 text-sm font-semibold text-[#141413] transition-colors cursor-pointer ${
                    activityOpen
                      ? "border-[#141413] bg-white"
                      : "border-border bg-white hover:border-[#141413]/40"
                  }`}
                >
                  <span className="truncate">{selectedActivityLabel}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-muted-foreground transition-transform ${
                      activityOpen ? "rotate-180 text-[#141413]" : ""
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {activityOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.14 }}
                      className="absolute left-0 right-0 mt-1.5 z-30 rounded-2xl border border-border bg-white p-1.5 shadow-[0_12px_28px_rgba(20,20,19,0.12)]"
                    >
                      {ACTIVITY_OPTIONS.map((opt) => {
                        const active = formData.activity_level === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setFormData((p) => ({
                                ...p,
                                activity_level: opt.value,
                              }));
                              setActivityOpen(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-bold transition-colors cursor-pointer ${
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

              <div className="space-y-1.5">
                <label
                  htmlFor="acc-height"
                  className="block text-xs font-bold text-muted-foreground"
                >
                  Tinggi Badan (cm)
                </label>
                <input
                  id="acc-height"
                  type="number"
                  min={50}
                  max={250}
                  placeholder="Contoh: 170"
                  value={formData.height_cm || ""}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      height_cm: Number(e.target.value) || 0,
                    }))
                  }
                  className="h-11 w-full rounded-2xl border border-border bg-white px-4 text-sm font-semibold text-[#141413] focus:outline-none focus:ring-2 focus:ring-[#141413]/20"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="acc-weight"
                  className="block text-xs font-bold text-muted-foreground"
                >
                  Berat Badan (kg)
                </label>
                <input
                  id="acc-weight"
                  type="number"
                  min={20}
                  max={300}
                  placeholder="Contoh: 65"
                  value={formData.weight_kg || ""}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      weight_kg: Number(e.target.value) || 0,
                    }))
                  }
                  className="h-11 w-full rounded-2xl border border-border bg-white px-4 text-sm font-semibold text-[#141413] focus:outline-none focus:ring-2 focus:ring-[#141413]/20"
                />
              </div>
            </div>
          </div>

          {/* Bottom Action Row */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-border/70">
            <button
              type="button"
              disabled={!isDirty}
              onClick={handleDiscard}
              className="h-10 rounded-full px-4 text-xs font-bold text-muted-foreground hover:text-[#141413] disabled:opacity-40 transition-colors cursor-pointer"
            >
              Batalkan
            </button>
            <button
              type="submit"
              disabled={!isDirty || updateProfile.isPending}
              className={`inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-extrabold transition-colors cursor-pointer ${
                isDirty
                  ? "bg-[#FFE766] border border-[#F0D75A] text-[#141413] hover:bg-[#F5D63D]"
                  : "bg-[#E7E7E2] text-[#7A7A74] cursor-not-allowed"
              }`}
            >
              {updateProfile.isPending && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              Simpan Perubahan
            </button>
          </div>
        </motion.form>

        {/* RIGHT (4 cols): HIGHLIGHT CARD + RESPONSIVE DISPLAY / THEME CARD */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          {/* Top Highlight Card — Opens exact user AI Chat session ID */}
          <motion.section
            variants={fadeSlideUp}
            initial="initial"
            animate="animate"
            transition={{ duration: 0.3, delay: 0.08, ease: "easeOut" }}
            className="rounded-3xl bg-[#141413] text-white p-6 shadow-[0_10px_30px_rgba(20,20,19,0.14)] flex flex-col justify-between gap-5"
          >
            <div className="space-y-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFE766] text-[#141413]">
                <Sparkles className="h-5 w-5" strokeWidth={2.3} />
              </span>
              <div>
                <h2 className="text-lg font-extrabold text-white tracking-tight">
                  Personalisasi AI Gree
                </h2>
                <p className="mt-1 text-xs text-white/70 leading-relaxed">
                  Lengkapi tinggi, berat badan, dan tingkat aktivitas agar
                  analisis kalori dan saran gizi AI lebih akurat.
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={openingGree}
              onClick={handleOpenGreeSession}
              className="inline-flex h-10 w-fit items-center gap-2 rounded-full bg-[#FFE766] hover:bg-[#F5D63D] px-5 text-xs font-extrabold text-[#141413] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {openingGree ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <>
                  Tanya Asisten Gree
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2.5} />
                </>
              )}
            </button>
          </motion.section>

          {/* Bottom Display & Theme Card (Fully Responsive stacked control) */}
          <motion.section
            variants={fadeSlideUp}
            initial="initial"
            animate="animate"
            transition={{ duration: 0.3, delay: 0.12, ease: "easeOut" }}
            className="flex-1 rounded-3xl bg-white border border-border p-6 shadow-[0_10px_30px_rgba(20,20,19,0.06)] space-y-5"
          >
            <h2 className="text-base font-extrabold text-[#141413]">
              Tampilan & Tema
            </h2>

            {/* Responsive Theme Segmented Control (full-width 3-col grid so it never overflows) */}
            <div className="space-y-2.5">
              <div>
                <p className="text-xs font-extrabold text-[#141413]">
                  Mode Tema
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Sinkron otomatis di seluruh halaman aplikasi
                </p>
              </div>

              <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#F6F6F3] border border-border p-1">
                {(
                  [
                    { key: "light", label: "Terang", Icon: Sun },
                    { key: "dark", label: "Gelap", Icon: Moon },
                    { key: "system", label: "Sistem", Icon: Monitor },
                  ] as {
                    key: ThemePref;
                    label: string;
                    Icon: React.ComponentType<{ className?: string }>;
                  }[]
                ).map(({ key, label, Icon }) => {
                  const active = settings.theme === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        updateSetting("theme", key, `Tema diubah ke ${label}`)
                      }
                      className={`group inline-flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? "bg-[#FFE766] text-[#141413] shadow-xs"
                          : "text-muted-foreground hover:text-[#141413]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:scale-115 group-hover:-rotate-12" />
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Reduce Motion Toggle */}
            <div className="flex items-center justify-between gap-3 pt-3 border-t border-border/70">
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[#141413]">
                  Kurangi Animasi
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Minimalkan efek transisi halaman
                </p>
              </div>
              <ToggleSwitch
                checked={settings.reduce_motion}
                onChange={(v) => updateSetting("reduce_motion", v)}
                label="Kurangi animasi"
              />
            </div>
          </motion.section>
        </div>
      </div>

      {/* ===== BOTTOM ROW: 3 EQUAL CARDS (NOTIFIKASI | PREFERENSI AI | INTEGRASI) ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {/* Card 1: Real Persisted Notifications */}
        <motion.section
          variants={fadeSlideUp}
          initial="initial"
          animate="animate"
          transition={{ duration: 0.32, delay: 0.14, ease: "easeOut" }}
          className="rounded-3xl bg-white border border-border p-6 shadow-[0_10px_30px_rgba(20,20,19,0.06)] space-y-5"
        >
          <h2 className="text-base font-extrabold text-[#141413]">Notifikasi</h2>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold text-[#141413]">
                  Pengingat Scan WhatsApp
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Pengingat harian jika belum mencatat makan
                </p>
              </div>
              <ToggleSwitch
                checked={settings.notif_daily_scan_wa}
                onChange={(v) => updateSetting("notif_daily_scan_wa", v)}
                label="Pengingat Scan WhatsApp"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold text-[#141413]">
                  Ringkasan Kalori Harian
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Update skor kesehatan & asupan otomatis
                </p>
              </div>
              <ToggleSwitch
                checked={settings.notif_daily_summary}
                onChange={(v) => updateSetting("notif_daily_summary", v)}
                label="Ringkasan Kalori Harian"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold text-[#141413]">
                  Balasan Konsultasi Dokter
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Pemberitahuan realtime saat dokter membalas
                </p>
              </div>
              <ToggleSwitch
                checked={settings.notif_doctor_reply}
                onChange={(v) => updateSetting("notif_doctor_reply", v)}
                label="Balasan Konsultasi Dokter"
              />
            </div>
          </div>
        </motion.section>

        {/* Card 2: Preferensi AI Gree (Persisted & Injected into AI Prompt) */}
        <motion.section
          variants={fadeSlideUp}
          initial="initial"
          animate="animate"
          transition={{ duration: 0.32, delay: 0.18, ease: "easeOut" }}
          className="rounded-3xl bg-white border border-border p-6 shadow-[0_10px_30px_rgba(20,20,19,0.06)] space-y-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-[#141413]">
              Pengaturan AI Gree
            </h2>
            <span className="rounded-full bg-[#FFE766] px-2.5 py-0.5 text-[11px] font-extrabold text-[#141413]">
              Aktif
            </span>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <p className="text-xs font-extrabold text-[#141413]">
                Gaya Jawaban AI
              </p>
              <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#F6F6F3] p-1 border border-border">
                {(
                  [
                    { key: "ringkas", label: "Ringkas" },
                    { key: "ramah", label: "Ramah" },
                    { key: "detail", label: "Detail" },
                  ] as { key: AITonePref; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => updateSetting("ai_tone", opt.key)}
                    className={`rounded-xl py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      settings.ai_tone === opt.key
                        ? "bg-[#141413] text-white"
                        : "text-muted-foreground hover:text-[#141413]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-extrabold text-[#141413]">
                Fokus Rekomendasi Gizi
              </p>
              <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#F6F6F3] p-1 border border-border">
                {(
                  [
                    { key: "seimbang", label: "Seimbang" },
                    { key: "turun_bb", label: "Turun BB" },
                    { key: "massa_otot", label: "Otot" },
                  ] as { key: AIFocusPref; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => updateSetting("ai_focus", opt.key)}
                    className={`rounded-xl py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      settings.ai_focus === opt.key
                        ? "bg-[#FFE766] text-[#141413]"
                        : "text-muted-foreground hover:text-[#141413]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <div>
                <p className="text-xs font-extrabold text-[#141413]">
                  Sertakan Referensi Medis
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Tampilkan sumber bacaan di jawaban AI
                </p>
              </div>
              <ToggleSwitch
                checked={settings.ai_include_sources}
                onChange={(v) => updateSetting("ai_include_sources", v)}
                label="Sertakan Referensi Medis"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold text-[#141413]">
                  Konteks Data Fisik
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Sesuaikan saran dengan BMI & profil fisikmu
                </p>
              </div>
              <ToggleSwitch
                checked={settings.ai_use_health_context}
                onChange={(v) => updateSetting("ai_use_health_context", v)}
                label="Konteks Data Fisik"
              />
            </div>
          </div>
        </motion.section>

        {/* Card 3: Linked Accounts & Session */}
        <motion.section
          variants={fadeSlideUp}
          initial="initial"
          animate="animate"
          transition={{ duration: 0.32, delay: 0.22, ease: "easeOut" }}
          className="rounded-3xl bg-white border border-border p-6 shadow-[0_10px_30px_rgba(20,20,19,0.06)] flex flex-col justify-between gap-5"
        >
          <div className="space-y-4">
            <h2 className="text-base font-extrabold text-[#141413]">
              Integrasi Terhubung
            </h2>

            <div className="space-y-3">
              <Link
                href="/dashboard/strava"
                className="group flex items-center justify-between gap-3 rounded-2xl p-2.5 -mx-2.5 hover:bg-[#F6F6F3] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FC4C02] text-white transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-6">
                    <Activity className="h-4 w-4" strokeWidth={2.3} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#141413]">
                      Strava
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      Sinkronisasi aktivitas olahraga
                    </p>
                  </div>
                </div>
                <CheckCircle2 className="h-4 w-4 text-[#15803D] shrink-0" />
              </Link>

              <Link
                href="/dashboard/parentalmode"
                className="group flex items-center justify-between gap-3 rounded-2xl p-2.5 -mx-2.5 hover:bg-[#F6F6F3] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFE766] text-[#141413] transition-transform duration-200 group-hover:scale-105 group-hover:rotate-6">
                    <HeartHandshake className="h-4 w-4" strokeWidth={2.3} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#141413]">
                      Mode Keluarga
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {hasFamily
                        ? familyResp?.data?.name || "Tergabung di grup keluarga"
                        : "Belum tergabung di keluarga"}
                    </p>
                  </div>
                </div>
                {hasFamily && (
                  <CheckCircle2 className="h-4 w-4 text-[#15803D] shrink-0" />
                )}
              </Link>

              <div className="flex items-center justify-between gap-3 rounded-2xl p-2.5 -mx-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F6F6F3] border border-border text-[#141413]">
                    <MessageSquareText className="h-4 w-4" strokeWidth={2.2} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#141413]">
                      WhatsApp Reminder
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      Pengingat otomatis
                    </p>
                  </div>
                </div>
                {settings.notif_daily_scan_wa && (
                  <CheckCircle2 className="h-4 w-4 text-[#15803D] shrink-0" />
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setConfirmLogoutOpen(true)}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[#B91C1C]/25 bg-[#FEF2F2]/60 hover:bg-[#FEF2F2] text-xs font-extrabold text-[#B91C1C] transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar dari Akun
          </button>
        </motion.section>
      </div>
      </div>

      <LogoutConfirmModal
        open={confirmLogoutOpen}
        onCancel={() => setConfirmLogoutOpen(false)}
        onConfirm={handleConfirmLogout}
      />
    </>
  );
}
