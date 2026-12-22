"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";

export default function Cta() {
  const router = useRouter();

  return (
    <div className="px-4 sm:px-8 py-16 sm:py-24 bg-[#F7F7F5]">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.35 }}
        className="relative rounded-[32px] max-w-5xl mx-auto overflow-hidden bg-[#FFE766] border border-[#F0D75A] shadow-[0_18px_40px_rgba(20,20,19,0.08)]"
      >
        <div className="px-6 py-14 sm:px-14 sm:py-20 text-center space-y-7">
          <h2 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#141413] leading-tight">
            Budayakan Hidup Sehat Dengan Jadi
            <br />
            Bagian Dari #SahabatSehat.
          </h2>

          <button
            type="button"
            onClick={() => router.push("/auth/register")}
            className="inline-flex h-13 items-center justify-center gap-2 rounded-2xl bg-[#141413] hover:bg-[#2A2A28] text-white font-extrabold text-base sm:text-lg px-8 shadow-[0_10px_24px_rgba(20,20,19,0.2)] transition-all hover:-translate-y-0.5 cursor-pointer"
          >
            Mulai Sekarang
            <ArrowRight className="h-5 w-5 text-[#FFE766]" strokeWidth={2.5} />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
