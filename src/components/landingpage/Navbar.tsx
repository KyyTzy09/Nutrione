"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { NutriOneLogo } from "@/components/ui/NutriOneLogo";

type NavbarProps = {
  onNavigate: (index: number) => void;
};

export default function Navbar({ onNavigate }: NavbarProps) {
  const router = useRouter();

  return (
    <nav className="fixed top-0 left-0 z-50 w-full bg-[#F7F7F5]/85 backdrop-blur-md border-b border-border/80">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 h-18 flex items-center justify-between">
        {/* Brand Logo */}
        <button
          type="button"
          onClick={() => onNavigate(0)}
          className="flex items-center gap-2.5 cursor-pointer"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-border shadow-2xs p-1">
            <NutriOneLogo className="h-full w-full" />
          </span>
          <span className="text-lg font-extrabold tracking-tight text-[#141413]">
            NutriOne
          </span>
        </button>

        {/* Navigation Links */}
        <div className="hidden md:flex items-center gap-8 text-sm font-bold text-[#5C5A55]">
          <button
            type="button"
            onClick={() => onNavigate(0)}
            className="hover:text-[#141413] transition-colors cursor-pointer"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => onNavigate(1)}
            className="hover:text-[#141413] transition-colors cursor-pointer"
          >
            Fact
          </button>
          <button
            type="button"
            onClick={() => onNavigate(2)}
            className="hover:text-[#141413] transition-colors cursor-pointer"
          >
            Features
          </button>
          <button
            type="button"
            onClick={() => onNavigate(3)}
            className="hover:text-[#141413] transition-colors cursor-pointer"
          >
            FAQ
          </button>
        </div>

        {/* Auth Actions */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => router.push("/auth/login")}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-border bg-white hover:bg-[#F6F6F3] px-4 text-xs sm:text-sm font-bold text-[#141413] transition-colors cursor-pointer"
          >
            Log In
          </button>

          <button
            type="button"
            onClick={() => router.push("/auth/register")}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#141413] hover:bg-[#2A2A28] px-4 sm:px-5 text-xs sm:text-sm font-extrabold text-white transition-colors cursor-pointer"
          >
            Register
            <ArrowRight className="h-3.5 w-3.5 text-[#FFE766]" strokeWidth={2.5} />
          </button>
        </div>
      </div>
    </nav>
  );
}
