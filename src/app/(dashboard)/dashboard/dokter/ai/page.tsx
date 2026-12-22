"use client";

import React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  Sparkles,
  FileText,
  BookOpenCheck,
  Zap,
  ArrowRight,
} from "lucide-react";

function DoctorAIIllustration() {
  return (
    <svg
      viewBox="0 0 260 170"
      fill="none"
      className="w-full max-w-[240px] h-auto mx-auto text-[#141413] dark:text-[#E2E1D8]"
      aria-hidden="true"
    >
      {/* Background clinical sheet */}
      <rect
        x="42"
        y="22"
        width="176"
        height="118"
        rx="18"
        fill="var(--secondary)"
        stroke="currentColor"
        strokeWidth="2.4"
      />
      {/* Top bar dots */}
      <circle cx="62" cy="40" r="3.5" fill="currentColor" fillOpacity="0.4" />
      <circle cx="75" cy="40" r="3.5" fill="currentColor" fillOpacity="0.4" />
      <circle cx="88" cy="40" r="3.5" fill="#FFE766" />
      <path d="M42 54H218" stroke="currentColor" strokeWidth="2" strokeOpacity="0.3" />

      {/* Clinical chart lines */}
      <path
        d="M62 84H126M62 98H112M62 112H98"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />

      {/* Glowing Yellow AI Core Badge */}
      <rect
        x="146"
        y="68"
        width="54"
        height="54"
        rx="14"
        fill="#FFE766"
        stroke="currentColor"
        strokeWidth="2.4"
      />
      <path
        d="M173 80L177 90L187 94L177 98L173 108L169 98L159 94L169 90L173 80Z"
        fill="#141413"
      />

      {/* Floating pulse pill */}
      <rect
        x="22"
        y="108"
        width="74"
        height="34"
        rx="12"
        fill="var(--card)"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      <path
        d="M34 125H44L49 116L55 133L60 122L64 125H84"
        stroke="#FFE766"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function DoctorAIPage() {
  return (
    <div className="max-w-4xl mx-auto pt-4 pb-8 space-y-6">
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="rounded-3xl bg-white border border-border p-7 sm:p-10 shadow-[0_10px_30px_rgba(20,20,19,0.06)] text-center space-y-7"
      >
        <DoctorAIIllustration />

        <div className="space-y-2 max-w-xl mx-auto">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE766] px-3.5 py-1 text-xs font-extrabold text-[#141413]">
            <Sparkles className="h-3.5 w-3.5" strokeWidth={2.3} />
            Fitur Sedang Dikembangkan
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#141413] tracking-tight pt-1">
            Asisten AI Khusus Dokter
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Pendamping klinis berbasis AI untuk membantu dokter meringkas riwayat
            gizi pasien, menyusun rekomendasi diet berbasis bukti, dan
            mempercepat sesi konsultasi.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left pt-2">
          <div className="rounded-2xl bg-[#F6F6F3] border border-border/70 p-4 space-y-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFE766] text-[#141413]">
              <FileText className="h-4 w-4" strokeWidth={2.3} />
            </span>
            <p className="text-sm font-extrabold text-[#141413]">
              Ringkasan Klinis
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Otomatis merangkum tren kalori, makro, dan keluhan pasien sebelum
              sesi dimulai.
            </p>
          </div>

          <div className="rounded-2xl bg-[#F6F6F3] border border-border/70 p-4 space-y-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#141413] text-[#FFE766]">
              <BookOpenCheck className="h-4 w-4" strokeWidth={2.3} />
            </span>
            <p className="text-sm font-extrabold text-[#141413]">
              Referensi Gizi Terkini
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Pencarian jurnal dan panduan nutrisi klinis secara instan saat
              menangani kasus khusus.
            </p>
          </div>

          <div className="rounded-2xl bg-[#F6F6F3] border border-border/70 p-4 space-y-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFE766] text-[#141413]">
              <Zap className="h-4 w-4" strokeWidth={2.3} />
            </span>
            <p className="text-sm font-extrabold text-[#141413]">
              Draf Saran Cepat
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Membantu menyusun rencana makan terstruktur untuk dikirim langsung
              ke pasien.
            </p>
          </div>
        </div>

        <div className="pt-2">
          <Link
            href="/dashboard/dokter/konsultasi"
            className="inline-flex h-11 items-center gap-2 rounded-2xl bg-[#141413] hover:bg-[#2A2A28] px-6 text-sm font-extrabold text-white transition-colors"
          >
            Kembali ke Konsultasi
            <ArrowRight className="h-4 w-4 text-[#FFE766]" />
          </Link>
        </div>
      </motion.section>
    </div>
  );
}
