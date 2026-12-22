"use client";

import React from "react";
import { motion } from "motion/react";

export function RegisterIllustration() {
  return (
    <svg
      viewBox="0 0 380 340"
      fill="none"
      className="w-full max-w-[380px] h-auto select-none"
      aria-label="Ilustrasi NutriOne Pantau Kesehatan & Keluarga"
    >
      {/* Soft warm backdrop shadow */}
      <ellipse cx="190" cy="296" rx="135" ry="18" fill="#141413" fillOpacity="0.08" />

      {/* Main Tablet Frame */}
      <rect
        x="72"
        y="36"
        width="236"
        height="248"
        rx="28"
        fill="#FFFFFF"
        stroke="#141413"
        strokeWidth="3.2"
      />

      {/* Top Charcoal Header inside Tablet */}
      <rect x="88" y="54" width="204" height="82" rx="18" fill="#141413" />

      {/* Animated Health Score Ring */}
      <circle
        cx="130"
        cy="95"
        r="24"
        stroke="#FFFFFF"
        strokeOpacity="0.16"
        strokeWidth="6"
      />
      <motion.circle
        cx="130"
        cy="95"
        r="24"
        stroke="#FFE766"
        strokeWidth="6"
        strokeLinecap="round"
        transform="rotate(-90 130 95)"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 0.86 }}
        transition={{ duration: 1.1, delay: 0.2, ease: "easeOut" }}
      />
      {/* Heart accent pulsing gently */}
      <motion.path
        d="M130 103C130 103 120 96.8 120 91.5C120 88.6 122.3 86.5 125 86.5C126.9 86.5 128.6 87.5 130 89.2C131.4 87.5 133.1 86.5 135 86.5C137.7 86.5 140 88.6 140 91.5C140 96.8 130 103 130 103Z"
        fill="#FFE766"
        animate={{ scale: [1, 1.12, 1] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
        style={{ transformOrigin: "130px 95px" }}
      />

      {/* Animated Header Metric Bars */}
      <motion.rect
        x="170"
        y="75"
        height="10"
        rx="5"
        fill="#FFE766"
        initial={{ width: 0 }}
        animate={{ width: 94 }}
        transition={{ duration: 0.8, delay: 0.25, ease: "easeOut" }}
      />
      <motion.rect
        x="170"
        y="93"
        height="8"
        rx="4"
        fill="#FFFFFF"
        fillOpacity="0.45"
        initial={{ width: 0 }}
        animate={{ width: 68 }}
        transition={{ duration: 0.8, delay: 0.4, ease: "easeOut" }}
      />
      <motion.rect
        x="170"
        y="109"
        height="8"
        rx="4"
        fill="#4ADE80"
        fillOpacity="0.85"
        initial={{ width: 0 }}
        animate={{ width: 84 }}
        transition={{ duration: 0.8, delay: 0.55, ease: "easeOut" }}
      />

      {/* Daily Checklist Row 1 */}
      <rect
        x="88"
        y="150"
        width="204"
        height="48"
        rx="14"
        fill="#F7F7F5"
        stroke="#E7E5E0"
        strokeWidth="2"
      />
      <motion.g
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.35, delay: 0.35 }}
        style={{ transformOrigin: "114px 174px" }}
      >
        <circle cx="114" cy="174" r="12" fill="#FFE766" stroke="#141413" strokeWidth="2" />
        <path
          d="M109 174L112.5 177.5L119.5 170.5"
          stroke="#141413"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </motion.g>
      <rect x="136" y="164" width="88" height="8" rx="4" fill="#141413" />
      <rect x="136" y="178" width="56" height="6" rx="3" fill="#9A968E" />
      <rect x="242" y="166" width="36" height="16" rx="8" fill="#141413" />

      {/* Daily Checklist Row 2 */}
      <rect
        x="88"
        y="210"
        width="204"
        height="48"
        rx="14"
        fill="#F7F7F5"
        stroke="#E7E5E0"
        strokeWidth="2"
      />
      <motion.g
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.35, delay: 0.55 }}
        style={{ transformOrigin: "114px 234px" }}
      >
        <circle cx="114" cy="234" r="12" fill="#15803D" />
        <path
          d="M109 234L112.5 237.5L119.5 230.5"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </motion.g>
      <rect x="136" y="224" width="98" height="8" rx="4" fill="#141413" />
      <rect x="136" y="238" width="66" height="6" rx="3" fill="#9A968E" />
      <rect x="242" y="226" width="36" height="16" rx="8" fill="#FFE766" stroke="#141413" strokeWidth="1.5" />

      {/* Floating Top-Right Doctor Chat Bubble with animated typing dots */}
      <g>
        <rect
          x="264"
          y="16"
          width="86"
          height="58"
          rx="18"
          fill="#FFE766"
          stroke="#141413"
          strokeWidth="2.8"
        />
        {[290, 307, 324].map((cx, idx) => (
          <motion.circle
            key={cx}
            cx={cx}
            cy="45"
            r="5"
            fill="#141413"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{
              duration: 1.2,
              repeat: Infinity,
              delay: idx * 0.22,
              ease: "easeInOut",
            }}
          />
        ))}
      </g>

      {/* Bottom-Left Leaf Badge */}
      <g>
        <rect
          x="24"
          y="196"
          width="74"
          height="74"
          rx="22"
          fill="#FFFFFF"
          stroke="#141413"
          strokeWidth="2.8"
        />
        <path
          d="M61 246C61 226 73 216 84 216C84 233 74 246 61 246Z"
          fill="#15803D"
          stroke="#141413"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M61 246C61 232 52 223 41 223C41 236 49 246 61 246Z"
          fill="#FFE766"
          stroke="#141413"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M61 246V256" stroke="#141413" strokeWidth="2.6" strokeLinecap="round" />
      </g>
    </svg>
  );
}
