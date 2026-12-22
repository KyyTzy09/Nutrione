"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Sparkles, ArrowRight, Loader2, BookOpenCheck, Utensils, HeartPulse } from "lucide-react";

import { useCreateChat } from "@/hooks/useCreateChat";
import { AssistantIllustration } from "@/components/dashboard/QuickActionIllustrations";

export default function AddChatPage() {
  const router = useRouter();

  const { createChat, isLoading } = useCreateChat({
    onSuccess: (chatId) => {
      router.push(`/dashboard/healtassistent?chatId=${chatId}`);
    },
  });

  return (
    <div className="max-w-2xl mx-auto pt-4 sm:pt-8 pb-8">
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="rounded-3xl bg-white border border-border p-6 sm:p-10 shadow-[0_12px_32px_rgba(20,20,19,0.08)] text-center space-y-7"
      >
        {/* Illustration */}
        <div className="mx-auto max-w-xs rounded-2xl bg-[#F6F6F3] border border-border/70 py-5 px-4">
          <AssistantIllustration />
        </div>

        {/* Title & Subtitle */}
        <div className="space-y-2 max-w-md mx-auto">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE766] px-3.5 py-1 text-xs font-extrabold text-[#141413]">
            <Sparkles className="h-3.5 w-3.5" strokeWidth={2.4} />
            Asisten Gizi Gree AI
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#141413] tracking-tight pt-1">
            Mulai Sesi Percakapan Baru
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Tanyakan seputar gizi harian, porsi makan, atau rekomendasi menu
            sehat yang disesuaikan dengan kondisi tubuhmu.
          </p>
        </div>

        {/* 3 Concise Capability Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
          <div className="rounded-2xl bg-[#F6F6F3] border border-border/70 p-3.5 space-y-1.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFE766] text-[#141413]">
              <Utensils className="h-4 w-4" strokeWidth={2.3} />
            </span>
            <p className="text-xs font-extrabold text-[#141413]">
              Saran Menu Harian
            </p>
            <p className="text-[11px] text-muted-foreground leading-snug">
              Ide porsi makan seimbang sesuai target kalorimu.
            </p>
          </div>

          <div className="rounded-2xl bg-[#F6F6F3] border border-border/70 p-3.5 space-y-1.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#141413] text-[#FFE766]">
              <BookOpenCheck className="h-4 w-4" strokeWidth={2.3} />
            </span>
            <p className="text-xs font-extrabold text-[#141413]">
              Berbasis Referensi
            </p>
            <p className="text-[11px] text-muted-foreground leading-snug">
              Jawaban informatif dilengkapi sumber bacaan gizi.
            </p>
          </div>

          <div className="rounded-2xl bg-[#F6F6F3] border border-border/70 p-3.5 space-y-1.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFE766] text-[#141413]">
              <HeartPulse className="h-4 w-4" strokeWidth={2.3} />
            </span>
            <p className="text-xs font-extrabold text-[#141413]">
              Personal & Adaptif
            </p>
            <p className="text-[11px] text-muted-foreground leading-snug">
              Menyesuaikan BMI, aktivitas, & preferensi AI-mu.
            </p>
          </div>
        </div>

        {/* Primary CTA */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => createChat()}
            disabled={isLoading}
            className="inline-flex h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-2xl bg-[#FFE766] border border-[#F0D75A] hover:bg-[#F5D63D] px-8 text-sm font-extrabold text-[#141413] shadow-[0_8px_20px_rgba(20,20,19,0.1)] transition-all hover:-translate-y-0.5 disabled:opacity-60 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Membuat Sesi...
              </>
            ) : (
              <>
                Buat Sesi Chat Baru
                <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
              </>
            )}
          </button>
        </div>
      </motion.section>
    </div>
  );
}
