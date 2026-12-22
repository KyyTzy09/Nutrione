"use client";

import React from "react";
import { motion } from "motion/react";

export function LoginScanIllustration() {
  return (
    <div className="relative w-full max-w-[440px] aspect-square mx-auto select-none overflow-hidden rounded-3xl">
      {/* Base 3D Generated NutriOne Illustration (stationary, crisp) */}
      <img
        src="/auth-illustration.jpg"
        alt="Ilustrasi NutriOne Scan Makanan AI"
        className="h-full w-full object-cover"
      />

      {/* 1. Animated Camera Scan Flash Cone + Flash LED Burst (dim -> bright flash -> dim) */}
      <svg
        viewBox="0 0 1000 1000"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        {/* Scan light cone from phone camera onto the food bowl */}
        <motion.path
          d="M538 498 L475 745 L715 745 Z"
          fill="url(#cameraScanBeam)"
          style={{ mixBlendMode: "screen" }}
          initial={{ opacity: 0.05 }}
          animate={{ opacity: [0.06, 0.92, 0.22, 0.06] }}
          transition={{
            duration: 3.4,
            repeat: Infinity,
            times: [0, 0.16, 0.45, 1],
            ease: "easeInOut",
          }}
        />

        {/* Camera flash starburst right on the phone's LED flash */}
        <motion.circle
          cx="538"
          cy="498"
          r="56"
          fill="url(#cameraFlashGlow)"
          style={{ mixBlendMode: "screen", transformOrigin: "538px 498px" }}
          initial={{ scale: 0.35, opacity: 0 }}
          animate={{ scale: [0.4, 1.35, 0.6, 0.4], opacity: [0.08, 1, 0.25, 0.08] }}
          transition={{
            duration: 3.4,
            repeat: Infinity,
            times: [0, 0.14, 0.4, 1],
            ease: "easeOut",
          }}
        />

        {/* Subtle warm glow around the Flame icon (appears on initial render then softly pulses) */}
        <motion.circle
          cx="768"
          cy="315"
          r="78"
          fill="url(#flameWarmGlow)"
          style={{ mixBlendMode: "screen", transformOrigin: "768px 315px" }}
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: [0.85, 1.12, 0.92, 1.08, 0.85], opacity: [0.2, 0.7, 0.3, 0.65, 0.2] }}
          transition={{ duration: 2.6, delay: 0.25, repeat: Infinity, ease: "easeInOut" }}
        />

        <defs>
          <linearGradient
            id="cameraScanBeam"
            x1="538"
            y1="498"
            x2="595"
            y2="745"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFFCE6" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#FFE766" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#FFE766" stopOpacity="0" />
          </linearGradient>

          <radialGradient id="cameraFlashGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="35%" stopColor="#FFF5B8" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#FFE766" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="flameWarmGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF3A1" stopOpacity="0.85" />
            <stop offset="55%" stopColor="#FFE766" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#FFE766" stopOpacity="0" />
          </radialGradient>
        </defs>
      </svg>

      {/* 2. Flame Reveal Mask (fades out on initial render so the flame pops into view) */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 1, scale: 1 }}
        animate={{ opacity: 0, scale: 0.7 }}
        transition={{ duration: 0.55, delay: 0.2, ease: "easeOut" }}
        className="pointer-events-none absolute rounded-full bg-[#FDF9EC]"
        style={{
          top: "24.5%",
          left: "70.5%",
          width: "13%",
          height: "13.5%",
        }}
      />

      {/* 3. Animated Progress Bar Overlays aligned over the 3 macro bars under the flame */}
      {/* Bar 1: Yellow (Karbo) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute overflow-hidden rounded-full bg-[#ECE7D8]"
        style={{ top: "39.7%", left: "67.4%", width: "18.8%", height: "2.6%" }}
      >
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-[#FACC15] to-[#FFE766]"
          initial={{ width: "0%" }}
          animate={{ width: ["0%", "73%", "66%", "73%"] }}
          transition={{
            duration: 2.2,
            delay: 0.35,
            repeat: Infinity,
            repeatDelay: 2.2,
            ease: "easeOut",
          }}
        />
      </div>

      {/* Bar 2: Green (Protein) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute overflow-hidden rounded-full bg-[#ECE7D8]"
        style={{ top: "44.3%", left: "67.4%", width: "18.8%", height: "2.6%" }}
      >
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-[#4CAF50] to-[#74C677]"
          initial={{ width: "0%" }}
          animate={{ width: ["0%", "46%", "41%", "46%"] }}
          transition={{
            duration: 2.2,
            delay: 0.5,
            repeat: Infinity,
            repeatDelay: 2.2,
            ease: "easeOut",
          }}
        />
      </div>

      {/* Bar 3: Charcoal (Lemak) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute overflow-hidden rounded-full bg-[#ECE7D8]"
        style={{ top: "48.9%", left: "67.4%", width: "18.8%", height: "2.6%" }}
      >
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-[#2D2D32] to-[#4A4A52]"
          initial={{ width: "0%" }}
          animate={{ width: ["0%", "76%", "70%", "76%"] }}
          transition={{
            duration: 2.2,
            delay: 0.65,
            repeat: Infinity,
            repeatDelay: 2.2,
            ease: "easeOut",
          }}
        />
      </div>
    </div>
  );
}
