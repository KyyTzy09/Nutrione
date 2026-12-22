"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useStore } from "@tanstack/react-store";
import { motion } from "motion/react";
import {
  Stethoscope,
  Sun,
  Moon,
  Monitor,
  Bell,
  LogOut,
  Mail,
} from "lucide-react";
import toast from "react-hot-toast";

import { userStore } from "@/common/lib/store";
import { authService } from "@/services/AuthService";
import {
  profileService,
  ThemePref,
  UserSettingsDto,
} from "@/services/ProfileService";
import { LogoutConfirmModal } from "@/components/ui/LogoutConfirmModal";

const SETTINGS_STORAGE_KEY = "nutrione_account_settings_v1";

function getInitials(name?: string): string {
  const parts = (name || "DR").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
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

export default function DoctorPengaturanPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useStore(userStore);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);

  const [theme, setTheme] = useState<ThemePref>("light");
  const [reduceMotion, setReduceMotion] = useState(false);
  const [notifPatientMsg, setNotifPatientMsg] = useState(true);

  const { data: settingsResp } = useQuery({
    queryKey: ["user-settings"],
    queryFn: () => profileService.getSettings(),
    retry: false,
    staleTime: 30_000,
  });

  const saveSettings = useMutation({
    mutationFn: (patch: Partial<UserSettingsDto>) =>
      profileService.updateSettings(patch),
    onSuccess: (res) => {
      if (res?.data) {
        queryClient.setQueryData(["user-settings"], res);
      }
    },
  });

  useEffect(() => {
    const s = settingsResp?.data;
    if (!s) return;
    setTheme(s.theme || "light");
    setReduceMotion(Boolean(s.reduce_motion));
    setNotifPatientMsg(Boolean(s.notif_doctor_reply));
    applyPreferencesToDOM(s.theme || "light", Boolean(s.reduce_motion));
  }, [settingsResp]);

  const handleThemeChange = (nextTheme: ThemePref, label: string) => {
    setTheme(nextTheme);
    applyPreferencesToDOM(nextTheme, reduceMotion);
    try {
      localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({ theme: nextTheme, reduce_motion: reduceMotion })
      );
    } catch {
      // ignore
    }
    saveSettings.mutate({ theme: nextTheme });
    toast.success(`Tema diubah ke ${label}`, { id: "doc-theme" });
  };

  const handleReduceMotion = (val: boolean) => {
    setReduceMotion(val);
    applyPreferencesToDOM(theme, val);
    try {
      localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({ theme, reduce_motion: val })
      );
    } catch {
      // ignore
    }
    saveSettings.mutate({ reduce_motion: val });
  };

  const handleNotifToggle = (val: boolean) => {
    setNotifPatientMsg(val);
    saveSettings.mutate({ notif_doctor_reply: val });
  };

  const handleConfirmLogout = async () => {
    setConfirmLogoutOpen(false);
    await authService.logout();
    router.replace("/auth/login");
  };

  const displayName = user?.name || "Dokter NutriOne";

  return (
    <>
      <div className="max-w-4xl mx-auto space-y-6 pt-3 pb-8">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#141413]">
            Pengaturan Dokter
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola identitas akun praktik, tampilan tema, dan notifikasi
            konsultasi pasien.
          </p>
        </div>

        {/* Doctor Identity Card */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl bg-[#141413] text-white p-6 shadow-[0_10px_30px_rgba(20,20,19,0.14)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#FFE766] text-xl font-extrabold text-[#141413]">
              {getInitials(displayName)}
            </div>
            <div className="min-w-0 space-y-1">
              <h2 className="text-xl font-extrabold text-white truncate">
                {displayName}
              </h2>
              <p className="inline-flex items-center gap-1.5 text-xs text-white/70 truncate">
                <Mail className="h-3.5 w-3.5 text-[#FFE766] shrink-0" />
                {user?.email || "dokter@nutrione.app"}
              </p>
            </div>
          </div>

          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#FFE766] px-3.5 py-1.5 text-xs font-extrabold text-[#141413]">
            <Stethoscope className="h-3.5 w-3.5" strokeWidth={2.3} />
            Dokter NutriOne
          </span>
        </motion.section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Tampilan & Tema */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="rounded-3xl bg-white border border-border p-6 shadow-[0_10px_30px_rgba(20,20,19,0.06)] space-y-5"
          >
            <h2 className="text-base font-extrabold text-[#141413]">
              Tampilan & Tema
            </h2>

            <div className="space-y-2.5">
              <p className="text-xs font-extrabold text-[#141413]">Mode Tema</p>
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
                    onClick={() => handleThemeChange(key, label)}
                    className={`group inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors cursor-pointer ${
                      theme === key
                        ? "bg-[#FFE766] text-[#141413] shadow-xs"
                        : "text-muted-foreground hover:text-[#141413]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 transition-transform duration-200 group-hover:scale-110" />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-border/70">
              <div>
                <p className="text-xs font-extrabold text-[#141413]">
                  Kurangi Animasi
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Minimalkan efek transisi halaman
                </p>
              </div>
              <ToggleSwitch
                checked={reduceMotion}
                onChange={handleReduceMotion}
                label="Kurangi animasi"
              />
            </div>
          </motion.section>

          {/* Notifikasi Khusus Dokter */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="rounded-3xl bg-white border border-border p-6 shadow-[0_10px_30px_rgba(20,20,19,0.06)] flex flex-col justify-between gap-5"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#141413]" />
                <h2 className="text-base font-extrabold text-[#141413]">
                  Notifikasi Konsultasi
                </h2>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-extrabold text-[#141413]">
                    Pesan Masuk dari Pasien
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Tampilkan notifikasi realtime saat pasien mengirim pesan
                    konsultasi baru
                  </p>
                </div>
                <ToggleSwitch
                  checked={notifPatientMsg}
                  onChange={handleNotifToggle}
                  label="Pesan masuk dari pasien"
                />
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
