"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";

const FAQ_ITEMS = [
  {
    q: "Apakah NutriOne gratis untuk digunakan?",
    a: "Ya, kamu bisa langsung mendaftar gratis dan memakai fitur NutriScan AI, kalender riwayat makan harian, asisten gizi Gree AI, Mode Keluarga, hingga konsultasi dokter.",
  },
  {
    q: "Bagaimana cara NutriScan menghitung kalori dari foto?",
    a: "Cukup foto makanan langsung dari kamera atau unggah gambarnya. AI NutriOne mengenali jenis hidangan—termasuk masakan tradisional Indonesia—beserta estimasi kalori, protein, karbohidrat, lemak, dan vitaminnya. Gambar non-makanan akan otomatis ditolak agar riwayatmu tetap akurat.",
  },
  {
    q: "Apakah Asisten Gree AI menggantikan konsultasi dokter?",
    a: "Tidak. Gree AI dirancang untuk edukasi gizi harian berbasis referensi terpercaya dan disesuaikan dengan profil fisikmu. Untuk keluhan medis atau saran klinis lebih lanjut, kamu bisa langsung chat dokter melalui fitur Konsultasi.",
  },
  {
    q: "Bagaimana cara kerja Mode Keluarga?",
    a: "Orang tua dapat membuat grup keluarga lalu membagikan link undangan 1x pakai sesuai peran (Orang Tua atau Anak). Setelah bergabung, asupan kalori harian dan grafik makan seluruh anggota dapat dipantau dalam satu layar.",
  },
  {
    q: "Apakah data kesehatan dan riwayat makan saya aman?",
    a: "Data akun, riwayat makan, dan percakapan konsultasimu dilindungi autentikasi terenkripsi dan hanya dapat diakses oleh kamu sendiri, anggota keluargamu (khusus ringkasan harian), serta dokter yang kamu ajak berkonsultasi.",
  },
];

export default function Faq() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section className="bg-[#F7F7F5] px-4 sm:px-8 py-16 sm:py-24">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.3 }}
          className="text-center space-y-2.5 mb-10"
        >
          <p className="text-xs font-extrabold uppercase tracking-widest text-[#9A7400]">
            Pertanyaan Umum
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141413]">
            Sering Ditanyakan Tentang NutriOne
          </h2>
          <p className="text-sm sm:text-base text-[#5C5A55]">
            Informasi singkat seputar fitur, akurasi AI, dan privasi datamu.
          </p>
        </motion.div>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={item.q}
                className="rounded-2xl bg-white border border-border shadow-2xs overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-extrabold text-[#141413]">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#5C5A55] transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-[#141413]" : ""
                    }`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden border-t border-border/70"
                    >
                      <p className="px-5 py-4 text-sm text-[#5C5A55] leading-relaxed">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
