"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutGrid,
  Scan,
  Sparkles,
  CalendarDays,
  MessageCircle,
  HeartHandshake,
  Activity,
  Stethoscope,
  LogOut,
  PanelLeftClose,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useStore } from "@tanstack/react-store";
import { userStore } from "@/common/lib/store";
import { useGetUserAIChat } from "@/hooks/useAIchat";
import { authService } from "@/services/AuthService";
import { LogoutConfirmModal } from "@/components/ui/LogoutConfirmModal";
import { NutriOneLogo } from "@/components/ui/NutriOneLogo";
import toast from "react-hot-toast";

type SidebarProps = {
  open: boolean;
  setOpen: (open: boolean) => void;
};

export default function Sidebar({ open, setOpen }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const currentUser = useStore(userStore);
  const isDoctor = currentUser?.role === "DOCTOR";
  const { data: AIChat, isPending } = useGetUserAIChat();
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);

  const menuItems = isDoctor
    ? [
        {
          label: "Dashboard",
          icon: LayoutGrid,
          path: "/dashboard/dokter",
          match: (p: string) => p === "/dashboard/dokter",
        },
        {
          label: "Konsultasi",
          icon: MessageCircle,
          path: "/dashboard/dokter/konsultasi",
          match: (p: string) => p.startsWith("/dashboard/dokter/konsultasi"),
        },
        {
          label: "Asisten AI",
          icon: Sparkles,
          path: "/dashboard/dokter/ai",
          match: (p: string) => p.startsWith("/dashboard/dokter/ai"),
        },
      ]
    : [
    {
      label: "Dashboard",
      icon: LayoutGrid,
      path: "/dashboard",
      match: (p: string) => p === "/dashboard",
    },
    {
      label: "Scan Makanan",
      icon: Scan,
      path: "/dashboard/scanmakanan",
      match: (p: string) => p.startsWith("/dashboard/scanmakanan"),
    },
    {
      label: "Asisten Gree",
      icon: Sparkles,
      path:
        AIChat?.data && !isPending
          ? `/dashboard/healtassistent?chatId=${AIChat?.data?.ID}`
          : "/dashboard/healtassistent/add",
      match: (p: string) => p.startsWith("/dashboard/healtassistent"),
    },
    {
      label: "Riwayat Harian",
      icon: CalendarDays,
      path: "/dashboard/riwayatharian",
      match: (p: string) => p.startsWith("/dashboard/riwayatharian"),
    },
    {
      label: "Konsultasi",
      icon: MessageCircle,
      path: "/dashboard/konsultasi",
      match: (p: string) => p.startsWith("/dashboard/konsultasi"),
    },
    {
      label: "Mode Keluarga",
      icon: HeartHandshake,
      path: "/dashboard/parentalmode",
      match: (p: string) => p.startsWith("/dashboard/parentalmode"),
    },
    {
      label: "Aktivitas Strava",
      icon: Activity,
      path: "/dashboard/strava",
      match: (p: string) => p.startsWith("/dashboard/strava"),
    },
  ];

  const handleConfirmLogout = async () => {
    setConfirmLogoutOpen(false);
    setOpen(false);
    await authService.logout();
    toast.success("Berhasil keluar");
    router.replace("/");
  };

  return (
    <>
      {/* ===== DESKTOP CURVED SOLID YELLOW ICON RAIL ===== */}
      <aside className="sidebar-rail fixed inset-y-0 left-0 z-40 hidden lg:flex w-[88px] flex-col items-center justify-center pointer-events-none select-none">
        {/* Organic Curved SVG Background */}
        <svg
          aria-hidden="true"
          viewBox="0 0 88 900"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full pointer-events-none"
        >
          <path
            d="M0,55 C0,105 76,115 76,185 L76,715 C76,785 0,795 0,845 Z"
            fill="#FFE766"
          />
        </svg>

        {/* Centered Icon Column */}
        <nav
          aria-label="Navigasi utama"
          className="relative z-10 flex flex-col items-center gap-2.5 pr-3 pointer-events-auto"
        >
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = item.match(pathname);

            return (
              <Link
                key={item.label}
                href={item.path}
                aria-label={item.label}
                className="group relative flex h-11 w-11 items-center justify-center rounded-2xl text-[#141413] transition-transform duration-150 active:scale-95"
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-2xl bg-white shadow-[0_6px_18px_rgba(20,20,19,0.12)]"
                  />
                )}
                <Icon
                  className={`relative z-10 h-5 w-5 transition-all duration-200 group-hover:scale-110 group-hover:-rotate-6 ${
                    active
                      ? "sidebar-active-icon opacity-100"
                      : "opacity-80 group-hover:opacity-100"
                  }`}
                  strokeWidth={active ? 2.4 : 2}
                />

                {/* Clean Hover Tooltip */}
                <span className="pointer-events-none absolute left-14 z-50 whitespace-nowrap rounded-lg bg-[#141413] px-2.5 py-1 text-xs font-semibold text-white opacity-0 translate-x-1 shadow-md transition-all duration-150 group-hover:opacity-100 group-hover:translate-x-0">
                  {item.label}
                </span>
              </Link>
            );
          })}

          <div className="my-1.5 h-px w-6 bg-[#141413]/20" />

          <button
            type="button"
            onClick={() => setConfirmLogoutOpen(true)}
            aria-label="Keluar"
            className="group relative flex h-10 w-10 items-center justify-center rounded-2xl text-[#141413]/80 hover:bg-[#141413]/10 hover:text-[#141413] transition-colors cursor-pointer"
          >
            <LogOut className="h-[18px] w-[18px]" strokeWidth={2} />
            <span className="pointer-events-none absolute left-14 z-50 whitespace-nowrap rounded-lg bg-[#141413] px-2.5 py-1 text-xs font-semibold text-white opacity-0 translate-x-1 shadow-md transition-all duration-150 group-hover:opacity-100 group-hover:translate-x-0">
              Keluar
            </span>
          </button>
        </nav>
      </aside>

      {/* ===== MOBILE SLIDE-OVER DRAWER ===== */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-40 bg-[#141413]/35 backdrop-blur-[1px] lg:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 34 }}
              className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-[#FFE766] text-[#141413] p-5 shadow-2xl lg:hidden"
            >
              <div className="mb-8 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white p-1 shadow-xs">
                    <NutriOneLogo className="h-full w-full" />
                  </span>
                  <span className="text-xl font-extrabold tracking-tight">
                    NutriOne
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Tutup menu"
                  className="group flex h-9 w-9 items-center justify-center rounded-xl bg-[#141413] hover:bg-[#2A2A28] transition-colors cursor-pointer shadow-xs"
                >
                  <PanelLeftClose
                    className="h-5 w-5 !text-[#FFE766] transition-transform duration-200 group-hover:-translate-x-0.5"
                    strokeWidth={2.2}
                  />
                </button>
              </div>

              <nav className="flex-1 space-y-1.5">
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  const active = item.match(pathname);

                  return (
                    <Link
                      key={item.label}
                      href={item.path}
                      onClick={() => setOpen(false)}
                      className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold transition-colors ${
                        active
                          ? "bg-white text-[#141413] shadow-sm"
                          : "text-[#141413]/85 hover:bg-[#141413]/10"
                      }`}
                    >
                      <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>

              <button
                type="button"
                onClick={() => setConfirmLogoutOpen(true)}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#141413] px-4 py-3 text-sm font-bold text-white transition-opacity hover:opacity-90 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Keluar
              </button>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <LogoutConfirmModal
        open={confirmLogoutOpen}
        onCancel={() => setConfirmLogoutOpen(false)}
        onConfirm={handleConfirmLogout}
      />
    </>
  );
}
