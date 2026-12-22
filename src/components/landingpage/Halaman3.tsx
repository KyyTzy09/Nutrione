"use client";

import React from "react";
import { motion } from "motion/react";
import {
  Scan,
  MessageCircle,
  Activity,
  Sparkles,
  HeartHandshake,
  CalendarDays,
  CheckCircle2,
} from "lucide-react";
import {
  ScanIllustration,
  AssistantIllustration,
  ConsultIllustration,
} from "@/components/dashboard/QuickActionIllustrations";

export default function Section3() {
  const coreFeatures = [
    {
      title: "NutriScan",
      desc: "Foto makananmu, dan AI NutriOne akan langsung menganalisis kandungan nutrisinya secara instan.",
      points: [
        "Dukung kamera langsung & upload foto",
        "Hitung kalori, protein, karbo, lemak, & vitamin",
        "Guard AI otomatis menolak gambar non-makanan",
      ],
      Icon: Scan,
      Illustration: ScanIllustration,
    },
    {
      title: "Konsultasi",
      desc: "Hubungi ahli gizi profesional secara langsung melalui NutriOne. Gak perlu antre di rumah sakit.",
      points: [
        "Chat realtime dengan status online & mengetik",
        "Dokter otomatis melihat ringkasan BMI & profilmu",
        "Riwayat sesi tersimpan rapi per percakapan",
      ],
      Icon: MessageCircle,
      Illustration: ConsultIllustration,
    },
    {
      title: "Integrasi Strava",
      desc: "Hubungkan Strava kamu untuk catat aktivitas secara otomatis.",
      points: [
        "Pantau kalori terbakar, durasi, & jarak olahraga",
        "Grafik distribusi aktivitas lari, gowes, & workout",
        "Sinkronisasi otomatis di balik layar",
      ],
      Icon: Activity,
      Illustration: AssistantIllustration,
    },
  ];

  const extraFeatures = [
    {
      title: "Asisten Gizi Gree AI",
      desc: "Tanya menu sehat, porsi makan, atau tips diet harian. Jawaban personal sesuai BMI & fokus gizimu lengkap dengan sumber bacaan terpercaya.",
      Icon: Sparkles,
      accent: "bg-[#FFE766] text-[#141413]",
    },
    {
      title: "Mode Keluarga",
      desc: "Pantau asupan kalori harian orang tua dan anak dalam satu grafik bersama. Cukup buat grup dan bagikan link undangan 1x pakai.",
      Icon: HeartHandshake,
      accent: "bg-[#FFE766] text-[#141413]",
    },
    {
      title: "Kalender Riwayat Harian",
      desc: "Telusuri catatan makan per tanggal lengkap dengan rincian makronutrisi, waktu makan pagi hingga malam, serta pengingat otomatis harian.",
      Icon: CalendarDays,
      accent: "bg-[#FFE766] text-[#141413]",
    },
  ];

  return (
    <section className="min-h-screen snap-start bg-[#F7F7F5] flex items-center px-4 sm:px-8 py-24 sm:py-28">
      <div className="max-w-6xl mx-auto w-full space-y-10">
        {/* Preserved Original Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.35 }}
          className="text-center space-y-4"
        >
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-[#141413]">
            NutriOne, Sahabat Sehatmu.
          </h2>
          <p className="text-base sm:text-lg text-[#5C5A55] max-w-3xl mx-auto leading-relaxed">
            Kami bantu kamu ngatur nutrisi, pantau olahraga, hingga konsultasi
            dokter dalam satu akses. Semua yang kamu butuhkan untuk jadi lebih
            sehat, kini lebih simpel.
          </p>
        </motion.div>

        {/* Top 3 Core Illustrated Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {coreFeatures.map((feat, idx) => {
            const Icon = feat.Icon;
            const Illustration = feat.Illustration;
            return (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.08 }}
                whileHover={{ y: -4 }}
                className="rounded-3xl bg-white border border-border p-6 shadow-[0_10px_30px_rgba(20,20,19,0.06)] flex flex-col justify-between gap-5"
              >
                <div className="rounded-2xl bg-[#F7F7F5] border border-border/60 py-5 px-4">
                  <Illustration />
                </div>

                <div className="space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFE766] text-[#141413]">
                        <Icon className="h-4 w-4" strokeWidth={2.4} />
                      </span>
                      <h3 className="text-xl font-extrabold text-[#141413]">
                        {feat.title}
                      </h3>
                    </div>
                    <p className="text-sm text-[#5C5A55] leading-relaxed">
                      {feat.desc}
                    </p>
                  </div>

                  <ul className="space-y-1.5 pt-2 border-t border-border/70">
                    {feat.points.map((pt) => (
                      <li
                        key={pt}
                        className="flex items-start gap-2 text-xs font-semibold text-[#141413]/85"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D] shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Bottom 3 Ecosystem Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {extraFeatures.map((feat, idx) => {
            const Icon = feat.Icon;
            return (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
                className="rounded-3xl bg-white border border-border p-6 shadow-[0_8px_24px_rgba(20,20,19,0.05)] space-y-3"
              >
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl ${feat.accent}`}
                >
                  <Icon className="h-5 w-5" strokeWidth={2.3} />
                </span>
                <h3 className="text-lg font-extrabold text-[#141413]">
                  {feat.title}
                </h3>
                <p className="text-sm text-[#5C5A55] leading-relaxed">
                  {feat.desc}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
