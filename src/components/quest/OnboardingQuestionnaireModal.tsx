"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useStore } from "@tanstack/react-store";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Moon,
} from "lucide-react";
import toast from "react-hot-toast";

import { userStore } from "@/common/lib/store";
import {
  QuestionnaireDto,
  UpdateQuestionnairesDto,
} from "@/common/dto/questionDto";
import {
  useGetQuestionnaire,
  useUpdateQuestionnaire,
} from "@/hooks/useQuestionare";
import { NutriOneLogo } from "@/components/ui/NutriOneLogo";

const EXERCISE_OPTIONS = [
  { label: "Kurang dari 1 Jam", value: "<1" },
  { label: "Lebih dari 1 Jam", value: ">1" },
  { label: "Lebih dari 2 Jam", value: ">2" },
  { label: "Lebih dari 3 Jam", value: ">3" },
];

const SLEEP_PRESETS = ["5", "6", "7", "8", "9"];

export function OnboardingQuestionnaireModal() {
  const currentUser = useStore(userStore);
  const queryClient = useQueryClient();

  const isDoctor = currentUser?.role === "DOCTOR";
  const userId = !isDoctor ? currentUser?.id || "" : "";

  const { data: rawQuestions, isLoading } = useGetQuestionnaire(userId);
  const { mutate: submitAnswers, isPending } = useUpdateQuestionnaire(userId);

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<UpdateQuestionnairesDto[]>([]);

  const questions: QuestionnaireDto[] = useMemo(() => {
    if (!Array.isArray(rawQuestions)) return [];
    return [...rawQuestions].sort((a, b) => a.Number - b.Number);
  }, [rawQuestions]);

  // Modal is mandatory whenever the user has at least 1 unanswered onboarding question
  const needsOnboarding = useMemo(() => {
    if (!userId || isLoading || questions.length === 0) return false;
    return questions.some(
      (q) => !q.Answer || String(q.Answer).trim() === ""
    );
  }, [userId, isLoading, questions]);

  // Pre-seed any already-saved answers and lock body scroll + block Escape while open
  useEffect(() => {
    if (!needsOnboarding) return;

    const existing: UpdateQuestionnairesDto[] = questions
      .filter((q) => q.Answer && String(q.Answer).trim() !== "")
      .map((q) => ({
        question_id: q.ID,
        number: q.Number,
        answer: q.Answer,
      }));
    if (existing.length > 0) {
      setAnswers((prev) => (prev.length > 0 ? prev : existing));
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const blockEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("keydown", blockEscape, true);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", blockEscape, true);
    };
  }, [needsOnboarding, questions]);

  if (!needsOnboarding) return null;

  const currentQuestion = questions[step] ?? questions[0];
  const currentAnswer =
    answers.find((a) => a.question_id === currentQuestion.ID)?.answer ?? "";

  const isLast = step === questions.length - 1;
  const progressPct = Math.round(((step + 1) / questions.length) * 100);

  const handleAnswer = (val: string) => {
    setAnswers((prev) => {
      const filtered = prev.filter(
        (a) => a.question_id !== currentQuestion.ID
      );
      return [
        ...filtered,
        {
          question_id: currentQuestion.ID,
          number: currentQuestion.Number,
          answer: val,
        },
      ];
    });
  };

  const handleNext = () => {
    if (!currentAnswer) return;
    if (step < questions.length - 1) {
      setStep((s) => s + 1);
    }
  };

  const handleBack = () => {
    if (step > 0) setStep((s) => s - 1);
  };

  const handleSubmit = () => {
    if (!currentAnswer || isPending) return;
    submitAnswers(answers, {
      onSuccess: () => {
        toast.success("Profil kesehatanmu siap! Selamat datang di NutriOne.");
        queryClient.invalidateQueries({ queryKey: ["questionnaire", userId] });
        queryClient.invalidateQueries({ queryKey: ["ai-insight-latest"] });
      },
      onError: () => {
        toast.error("Gagal menyimpan jawaban. Silakan coba lagi.");
      },
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-[#141413]/70 backdrop-blur-[2px]"
    >
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28, ease: "easeOut" }}
        className="w-full max-w-lg rounded-3xl bg-white border border-border shadow-2xl overflow-hidden"
      >
        {/* Top Charcoal Header + Progress Bar */}
        <div className="bg-[#141413] text-white p-6 space-y-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white p-1.5 shadow-xs">
              <NutriOneLogo className="h-full w-full" />
            </span>
            <div>
              <h2
                id="onboarding-title"
                className="text-lg font-extrabold text-white tracking-tight"
              >
                Lengkapi Profil Kesehatanmu
              </h2>
              <p className="text-xs text-white/70">
                Langkah {step + 1} dari {questions.length} · wajib diisi untuk
                personalisasi AI
              </p>
            </div>
          </div>

          <div className="h-2 w-full rounded-full bg-white/12 overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-[#FFE766]"
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            />
          </div>
        </div>

        {/* Question Body with Smooth Step Transition */}
        <div className="p-6 space-y-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentQuestion.ID}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="space-y-5"
            >
              <h3 className="text-lg sm:text-xl font-extrabold text-[#141413] leading-snug">
                {currentQuestion.Question}
              </h3>

              {/* Step 0 & 1: Ya / Tidak */}
              {(step === 0 || step === 1) && (
                <div className="grid grid-cols-2 gap-3">
                  {["Ya", "Tidak"].map((val) => {
                    const active = currentAnswer === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => handleAnswer(val)}
                        className={`flex items-center justify-between rounded-2xl border p-4 text-sm font-extrabold transition-all cursor-pointer ${
                          active
                            ? "bg-[#FFE766] border-[#E6C938] text-[#141413] shadow-sm"
                            : "bg-[#F6F6F3] border-border text-[#141413] hover:border-[#141413]/35"
                        }`}
                      >
                        <span>{val}</span>
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-full ${
                            active
                              ? "bg-[#141413] text-[#FFE766]"
                              : "border border-border bg-white"
                          }`}
                        >
                          {active && <Check className="h-3 w-3" strokeWidth={3} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Step 2: Sleep Duration Slider + Quick Presets */}
              {step === 2 && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-[#F6F6F3] border border-border p-5 text-center space-y-3">
                    <div className="inline-flex items-center gap-2 text-[#141413]">
                      <Moon className="h-5 w-5 text-[#C99700]" />
                      <span className="text-3xl font-extrabold tabular-nums">
                        {currentAnswer || "7"} Jam
                      </span>
                    </div>

                    <input
                      type="range"
                      min={1}
                      max={12}
                      value={currentAnswer || "7"}
                      onChange={(e) => handleAnswer(e.target.value)}
                      className="w-full accent-[#141413] cursor-pointer"
                    />

                    <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
                      <span>1 Jam</span>
                      <span>6 Jam</span>
                      <span>12 Jam</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {SLEEP_PRESETS.map((hr) => {
                      const active = currentAnswer === hr;
                      return (
                        <button
                          key={hr}
                          type="button"
                          onClick={() => handleAnswer(hr)}
                          className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
                            active
                              ? "bg-[#FFE766] text-[#141413] border border-[#E6C938]"
                              : "bg-[#F6F6F3] text-muted-foreground hover:text-[#141413]"
                          }`}
                        >
                          {hr} Jam
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Step 3+: Exercise Duration Options */}
              {step >= 3 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {EXERCISE_OPTIONS.map((opt) => {
                    const active = currentAnswer === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleAnswer(opt.value)}
                        className={`flex items-center justify-between rounded-2xl border p-3.5 text-left text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                          active
                            ? "bg-[#FFE766] border-[#E6C938] text-[#141413] shadow-sm"
                            : "bg-[#F6F6F3] border-border text-[#141413] hover:border-[#141413]/35"
                        }`}
                      >
                        <span>{opt.label}</span>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                            active
                              ? "bg-[#141413] text-[#FFE766]"
                              : "border border-border bg-white"
                          }`}
                        >
                          {active && <Check className="h-3 w-3" strokeWidth={3} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Footer Buttons */}
          <div className="flex items-center justify-between gap-3 pt-3 border-t border-border/70">
            <button
              type="button"
              onClick={handleBack}
              disabled={step === 0 || isPending}
              className="inline-flex h-11 items-center gap-1.5 rounded-2xl bg-[#F6F6F3] hover:bg-[#ECECE8] px-4 text-xs font-bold text-[#141413] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Kembali
            </button>

            {!isLast ? (
              <button
                type="button"
                disabled={!currentAnswer}
                onClick={handleNext}
                className="inline-flex h-11 items-center gap-2 rounded-2xl bg-[#141413] hover:bg-[#2A2A28] px-6 text-xs sm:text-sm font-extrabold text-white disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                Lanjut
                <ArrowRight className="h-4 w-4 text-[#FFE766]" />
              </button>
            ) : (
              <button
                type="button"
                disabled={!currentAnswer || isPending}
                onClick={handleSubmit}
                className="inline-flex h-11 items-center gap-2 rounded-2xl bg-[#FFE766] border border-[#F0D75A] hover:bg-[#F5D63D] px-6 text-xs sm:text-sm font-extrabold text-[#141413] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" strokeWidth={2.4} />
                    Selesai & Mulai
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
