"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { NutriOneLogo } from "@/components/ui/NutriOneLogo";

interface AuthShellProps {
  mode: "login" | "register";
  title: string;
  subtitleText: string;
  subtitleLinkLabel: string;
  subtitleLinkHref: string;
  leftHeadline: React.ReactNode;
  illustrationNode: React.ReactNode;
  children: React.ReactNode;
}

export function AuthShell({
  mode,
  title,
  subtitleText,
  subtitleLinkLabel,
  subtitleLinkHref,
  leftHeadline,
  illustrationNode,
  children,
}: AuthShellProps) {
  const isRegister = mode === "register";

  // Public auth screens stay in crisp NutriOne Light Mode
  useEffect(() => {
    document.documentElement.classList.remove("dark");
  }, []);

  return (
    <div className="min-h-screen w-full bg-white grid grid-cols-1 lg:grid-cols-2 overflow-x-hidden">
      {/* ===== ILLUSTRATION PANEL (Full-height half screen; Left on Login, Right on Register) ===== */}
      <motion.div
        key={`illus-${mode}`}
        initial={{ opacity: 0, x: isRegister ? 24 : -24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.38, ease: "easeOut" }}
        className={`relative hidden lg:flex flex-col justify-between bg-[#FFF9DC] px-12 xl:px-16 py-12 overflow-hidden ${
          isRegister ? "lg:order-2" : "lg:order-1"
        }`}
      >
        <div className="relative z-10 max-w-md">
          <h2 className="text-3xl xl:text-[34px] font-extrabold leading-snug tracking-tight text-[#141413]">
            {leftHeadline}
          </h2>
        </div>

        <div className="relative z-10 flex items-center justify-center my-auto py-6">
          {illustrationNode}
        </div>

        <p className="relative z-10 text-xs font-semibold text-[#5C5A55]">
          NutriOne · Pendamping Nutrisi & Kesehatan AI
        </p>
      </motion.div>

      {/* ===== FORM PANEL (Full-height half screen; Right on Login, Left on Register) ===== */}
      <motion.div
        key={`form-${mode}`}
        initial={{ opacity: 0, x: isRegister ? -24 : 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.38, ease: "easeOut" }}
        className={`relative bg-white px-6 py-10 sm:px-12 lg:px-16 flex flex-col justify-center ${
          isRegister ? "lg:order-1" : "lg:order-2"
        }`}
      >
        <div className="w-full max-w-md mx-auto space-y-6">
          {/* Brand + Title */}
          <div className="text-center space-y-2">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 mb-1 group"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-border shadow-2xs p-1 transition-transform duration-200 group-hover:scale-105">
                <NutriOneLogo className="h-full w-full" />
              </span>
              <span className="text-xl font-extrabold tracking-tight text-[#141413]">
                NutriOne
              </span>
            </Link>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141413]">
              {title}
            </h1>
          </div>

          {children}

          {/* Switch Auth Mode Link BELOW the Submit Button */}
          <p className="text-center text-xs sm:text-sm text-[#5C5A55] pt-1">
            {subtitleText}{" "}
            <Link
              href={subtitleLinkHref}
              className="font-extrabold text-[#141413] underline decoration-[#FFE766] decoration-2 underline-offset-4 hover:text-[#9A7400] transition-colors"
            >
              {subtitleLinkLabel}
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
