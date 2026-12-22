"use client";

import React from "react";
import { motion } from "motion/react";
import CountUp from "../../common/reactbits/CountUp";

export default function Section2() {
  return (
    <section className="relative min-h-screen snap-start flex flex-col items-center justify-center bg-yellow-section z-0 px-4 pt-36 sm:pt-44 pb-16">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.35 }}
        className="max-w-4xl mx-auto text-center space-y-5"
      >
        <h2 className="text-[#141413] font-extrabold text-3xl sm:text-5xl md:text-6xl tracking-[-0.03em] leading-[1.12]">
          <span className="inline-block rounded-2xl bg-[#141413] text-[#FFE766] px-4 py-1 mr-2 tabular-nums shadow-md">
            <CountUp
              from={0}
              to={130000000}
              separator=","
              direction="up"
              duration={1}
              className="count-up-text"
            />
          </span>
          <br className="sm:hidden" />
          orang di Indonesia
          <br />
          memiliki masalah berat badan.
        </h2>

        <p className="inline-flex items-center rounded-full bg-white/80 border border-[#141413]/15 px-5 py-2 text-xs sm:text-sm font-bold text-[#141413]">
          Data Olahan SKI 2023, Kementrian Kesehatan RI
        </p>
      </motion.div>
    </section>
  );
}
