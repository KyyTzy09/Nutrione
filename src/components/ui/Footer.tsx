"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck, Sparkles, HeartPulse } from "lucide-react";
import { NutriOneLogo } from "@/components/ui/NutriOneLogo";

export default function Footer() {
  return (
    <footer className="border-t border-border bg-white text-[#141413]">
      <div className="mx-auto max-w-7xl px-4 sm:px-8 pt-14 pb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-10 border-b border-border/80">
          {/* Col 1: Brand & Mission (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-border p-1 shadow-2xs">
                <NutriOneLogo className="h-full w-full" />
              </span>
              <span className="text-xl font-extrabold tracking-tight text-[#141413]">
                NutriOne
              </span>
            </Link>

            <p className="text-sm text-[#5C5A55] leading-relaxed max-w-sm">
              Pendamping nutrisi dan kesehatan berbasis AI untuk membantu
              individu, keluarga, dan dokter memantau pola makan serta gaya
              hidup sehat secara praktis setiap hari.
            </p>

            {/* Social Icons */}
            <div className="flex items-center gap-2.5 pt-1">
              {[
                {
                  label: "X",
                  d: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z",
                },
                {
                  label: "Instagram",
                  d: "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z",
                },
                {
                  label: "YouTube",
                  d: "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z",
                },
                {
                  label: "LinkedIn",
                  d: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
                },
              ].map((s) => (
                <a
                  key={s.label}
                  href="#"
                  aria-label={s.label}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F6F6F3] border border-border text-[#141413] hover:bg-[#FFE766] hover:border-[#F0D75A] transition-colors"
                >
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d={s.d} />
                  </svg>
                </a>
              ))}
            </div>
          </div>

          {/* Col 2: Fitur Utama (3 cols) */}
          <div className="lg:col-span-3 space-y-3.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#141413]">
              Fitur Utama
            </h3>
            <ul className="space-y-2.5 text-sm text-[#5C5A55]">
              <li>
                <Link
                  href="/dashboard/scanmakanan"
                  className="hover:text-[#141413] font-medium transition-colors"
                >
                  NutriScan AI (Foto & Kamera)
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/healtassistent"
                  className="hover:text-[#141413] font-medium transition-colors"
                >
                  Asisten Gizi Gree AI
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/konsultasi"
                  className="hover:text-[#141413] font-medium transition-colors"
                >
                  Konsultasi Dokter Realtime
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/parentalmode"
                  className="hover:text-[#141413] font-medium transition-colors"
                >
                  Mode Keluarga
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/riwayatharian"
                  className="hover:text-[#141413] font-medium transition-colors"
                >
                  Kalender Riwayat Harian
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Akses Cepat (2 cols) */}
          <div className="lg:col-span-2 space-y-3.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#141413]">
              Mulai Cepat
            </h3>
            <ul className="space-y-2.5 text-sm text-[#5C5A55]">
              <li>
                <Link
                  href="/auth/login"
                  className="hover:text-[#141413] font-medium transition-colors"
                >
                  Masuk Akun
                </Link>
              </li>
              <li>
                <Link
                  href="/auth/register"
                  className="hover:text-[#141413] font-medium transition-colors"
                >
                  Daftar Gratis
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/strava"
                  className="hover:text-[#141413] font-medium transition-colors"
                >
                  Aktivitas Strava
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Komitmen & Catatan Medis (3 cols) */}
          <div className="lg:col-span-3 space-y-3.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#141413]">
              Komitmen Kami
            </h3>
            <div className="space-y-3 text-xs text-[#5C5A55]">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 text-[#15803D] shrink-0 mt-0.5" />
                <span>
                  Data profil, riwayat makan, dan sesi konsultasi dilindungi
                  autentikasi terenkripsi.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <Sparkles className="h-4 w-4 text-[#C99700] shrink-0 mt-0.5" />
                <span>
                  Analisis nutrisi AI bersifat edukatif dan tidak menggantikan
                  diagnosis medis dokter.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <HeartPulse className="h-4 w-4 text-[#141413] shrink-0 mt-0.5" />
                <span>
                  Dibangun untuk mendukung kebiasaan makan sehat masyarakat
                  Indonesia.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Row */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#5C5A55]">
          <p>© {new Date().getFullYear()} NutriOne. Seluruh hak cipta dilindungi.</p>
          <span className="inline-flex items-center rounded-full bg-[#FFE766] px-3 py-1 font-extrabold text-[#141413]">
            #SahabatSehat
          </span>
        </div>
      </div>
    </footer>
  );
}
