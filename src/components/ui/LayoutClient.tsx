"use client";

import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  User,
  ChevronsRight,
} from "lucide-react";
import Sidebar from "@/components/ui/Sidebar";
import { NotificationDropdown } from "@/components/ui/NotificationDropdown";
import { OnboardingQuestionnaireModal } from "@/components/quest/OnboardingQuestionnaireModal";
import { NutriOneLogo } from "@/components/ui/NutriOneLogo";
import { Toaster } from "react-hot-toast";
import { RealtimeProvider } from "@/providers/RealtimeProvider";
import { useQuery } from "@tanstack/react-query";
import { useStore } from "@tanstack/react-store";
import { userStore } from "@/common/lib/store";
import { profileService, ThemePref } from "@/services/ProfileService";

type SidebarLayoutContextValue = {
  sidebarCollapsed: boolean;
};

const SidebarLayoutContext = createContext<
  SidebarLayoutContextValue | undefined
>(undefined);

export function useSidebarLayout() {
  const ctx = useContext(SidebarLayoutContext);
  if (!ctx) {
    throw new Error("useSidebarLayout must be used within LayoutClient");
  }
  return ctx;
}

function getPageTitle(pathname: string): string {
  if (pathname === "/dashboard") return "Dashboard";
  if (pathname.startsWith("/dashboard/scanmakanan/result")) return "Hasil Scan";
  if (pathname.startsWith("/dashboard/scanmakanan")) return "NutriScan";
  if (pathname.startsWith("/dashboard/healtassistent")) return "Asisten Gree";
  if (pathname.startsWith("/dashboard/riwayatharian")) return "Riwayat Harian";
  if (pathname.startsWith("/dashboard/konsultasi/chat")) return "Ruang Konsultasi";
  if (pathname.startsWith("/dashboard/konsultasi")) return "Konsultasi";
  if (pathname.startsWith("/dashboard/parentalmode/add")) return "Buat Keluarga";
  if (pathname.startsWith("/dashboard/parentalmode/join")) return "Gabung Keluarga";
  if (pathname.startsWith("/dashboard/parentalmode")) return "Mode Keluarga";
  if (pathname.startsWith("/dashboard/strava")) return "Aktivitas Strava";
  if (pathname.startsWith("/dashboard/profile")) return "Akun";
  if (pathname.startsWith("/dashboard/dokter/konsultasi")) return "Konsultasi";
  if (pathname.startsWith("/dashboard/dokter/ai")) return "Asisten AI";
  if (pathname.startsWith("/dashboard/dokter/pengaturan")) return "Pengaturan";
  if (pathname.startsWith("/dashboard/dokter")) return "Dashboard";
  return "Dashboard";
}

function applyThemePreferences(theme?: ThemePref, reduceMotion?: boolean) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const mode = theme || "light";
  if (mode === "dark") {
    root.classList.add("dark");
  } else if (mode === "light") {
    root.classList.remove("dark");
  } else {
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches;
    root.classList.toggle("dark", prefersDark);
  }
  root.classList.toggle("reduce-motion", Boolean(reduceMotion));
}

export default function LayoutClient({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();

  // Fetch user settings from backend right after login so theme & preferences sync automatically
  const { data: settingsResp } = useQuery({
    queryKey: ["user-settings"],
    queryFn: () => profileService.getSettings(),
    retry: false,
    staleTime: 60_000,
  });

  // 1. Apply cached localStorage preferences immediately on mount (zero flicker)
  useEffect(() => {
    const applySavedPreferences = () => {
      try {
        const raw = localStorage.getItem("nutrione_account_settings_v1");
        if (!raw) return;
        const parsed = JSON.parse(raw) as {
          theme?: ThemePref;
          reduceMotion?: boolean;
          reduce_motion?: boolean;
        };
        applyThemePreferences(
          parsed.theme,
          Boolean(parsed.reduce_motion ?? parsed.reduceMotion)
        );
      } catch {
        // ignore invalid storage
      }
    };

    applySavedPreferences();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", applySavedPreferences);
    return () => mq.removeEventListener("change", applySavedPreferences);
  }, []);

  // 2. Sync authoritative backend settings as soon as user logs into dashboard
  useEffect(() => {
    const s = settingsResp?.data;
    if (!s) return;
    applyThemePreferences(s.theme, s.reduce_motion);
    try {
      localStorage.setItem("nutrione_account_settings_v1", JSON.stringify(s));
    } catch {
      // ignore storage quota
    }
  }, [settingsResp]);

  const value = useMemo(() => ({ sidebarCollapsed: false }), []);
  const currentUser = useStore(userStore);
  const isDoctor = currentUser?.role === "DOCTOR";
  const pageTitle = getPageTitle(pathname);
  const isProfileActive = isDoctor
    ? pathname.startsWith("/dashboard/dokter/pengaturan")
    : pathname.startsWith("/dashboard/profile");

  return (
    <RealtimeProvider>
      <SidebarLayoutContext.Provider value={value}>
        <Toaster position="top-right" />
        <OnboardingQuestionnaireModal />
        <div className="min-h-screen bg-canvas text-foreground">
          <Sidebar open={sidebarOpen} setOpen={setSidebarOpen} />

          {/* Main Area offset for the curved yellow icon rail on desktop */}
          <div className="flex min-h-screen flex-col lg:pl-[88px]">
            {/* ===== CLEAN TOP UTILITY BAR ===== */}
            <header className="sticky top-0 z-30 bg-canvas/90 backdrop-blur-md">
              <div className="mx-auto flex h-18 w-full max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-8">
                {/* Left: Mobile Trigger + Breadcrumb */}
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSidebarOpen(true)}
                    aria-label="Buka menu"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-border text-foreground lg:hidden"
                  >
                    <Menu className="h-5 w-5" />
                  </button>

                  <nav
                    aria-label="Breadcrumb"
                    className="flex items-center gap-1.5 text-sm sm:text-[15px] min-w-0"
                  >
                    <Link
                      href={isDoctor ? "/dashboard/dokter" : "/dashboard"}
                      className="inline-flex items-center gap-2 font-extrabold text-muted-foreground hover:text-[#141413] transition-colors shrink-0"
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white border border-border p-0.5 shadow-2xs">
                        <NutriOneLogo className="h-full w-full" />
                      </span>
                      <span>NutriOne</span>
                    </Link>
                    <ChevronsRight
                      className="h-4 w-4 text-muted-foreground/70 shrink-0"
                      strokeWidth={2.2}
                    />
                    <span className="font-extrabold text-[#141413] truncate">
                      {pageTitle}
                    </span>
                  </nav>
                </div>

                {/* Right: Notification Dropdown & Profile Icon */}
                <div className="flex items-center gap-2 shrink-0">
                  <NotificationDropdown />

                  <Link
                    href={
                      isDoctor
                        ? "/dashboard/dokter/pengaturan"
                        : "/dashboard/profile"
                    }
                    aria-label={isDoctor ? "Pengaturan Dokter" : "Profil"}
                    title={isDoctor ? "Pengaturan Dokter" : "Profil"}
                    className={`group flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                      isProfileActive
                        ? "bg-[#FFE766] border-[#F0D75A] text-[#141413]"
                        : "bg-[#141413] border-[#141413] text-white hover:bg-[#2A2A28]"
                    }`}
                  >
                    <User
                      className="h-[18px] w-[18px] transition-transform duration-200 group-hover:scale-110"
                      strokeWidth={2.2}
                    />
                  </Link>
                </div>
              </div>
            </header>

            <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 sm:px-8 pb-10 pt-2">
              {children}
            </main>
          </div>
        </div>
      </SidebarLayoutContext.Provider>
    </RealtimeProvider>
  );
}
