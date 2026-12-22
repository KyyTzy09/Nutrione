"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import { ArrowRight, Sparkles } from "lucide-react";
import SplitText from "../../common/reactbits/SplitText";

export default function Hero() {
  return (
    <section className="px-4 sm:px-8 pt-28 sm:pt-32">
      <div className="max-w-4xl mx-auto flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="inline-flex items-center gap-2 rounded-full bg-white border border-border px-4 py-1.5 shadow-xs mb-5"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FFE766] text-[#141413]">
            <Sparkles className="h-3.5 w-3.5" strokeWidth={2.4} />
          </span>
          <span className="text-xs sm:text-sm font-extrabold text-[#141413]">
            AI Nutrition
          </span>
        </motion.div>

        <SplitText
          text="Cek Nutrisi Lebih Mudah, Hidup Lebih Sehat."
          className="text-[#141413] font-extrabold text-4xl sm:text-5xl md:text-6xl tracking-[-0.03em] leading-[1.08] mb-5 text-center"
          delay={60}
          duration={0.55}
          ease="power3.out"
          splitType="chars"
          from={{ opacity: 0, y: 32 }}
          to={{ opacity: 1, y: 0 }}
          threshold={0.1}
          rootMargin="-100px"
          textAlign="center"
          onLetterAnimationComplete={() => {}}
        />

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.12 }}
          className="text-[#5C5A55] text-sm sm:text-base md:text-lg leading-relaxed font-medium max-w-2xl"
        >
          NutriOne membantu menganalisis asupan makanan, aktivitas, dan
          kebiasaan harianmu secara otomatis, sehingga kamu dapat memahami
          kebutuhan nutrisi tubuh dengan lebih akurat.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.2 }}
          className="mt-6 flex flex-wrap items-center justify-center gap-3"
        >
          <Link
            href="/auth/register"
            className="inline-flex h-12 items-center gap-2 rounded-2xl bg-[#FFE766] border border-[#F0D75A] hover:bg-[#F5D63D] px-6 text-sm font-extrabold text-[#141413] shadow-[0_8px_20px_rgba(20,20,19,0.08)] transition-all hover:-translate-y-0.5"
          >
            Mulai Gratis Sekarang
            <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
          </Link>
          <Link
            href="/auth/login"
            className="inline-flex h-12 items-center rounded-2xl bg-white border border-border hover:bg-[#F6F6F3] px-6 text-sm font-bold text-[#141413] transition-colors"
          >
            Masuk ke Akun
          </Link>
        </motion.div>
      </div>

      {/* Preserved Original Hero Image overlapping smoothly into Fact Section */}
      <div className="relative z-20 flex justify-center mt-4">
        <Image
          src="/group-191.png"
          width={600}
          height={550}
          alt="Tampilan NutriOne"
          priority
          className="relative sm:absolute mt-2 translate-y-4 sm:translate-y-8 w-[88%] max-w-[560px] h-auto drop-shadow-[0_24px_45px_rgba(20,20,19,0.18)]"
        />
      </div>
    </section>
  );
}
