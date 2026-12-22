"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Mail,
  Lock,
  UserRound,
  Calendar,
  Phone,
  Eye,
  EyeOff,
  ChevronDown,
  Check,
  Loader2,
  ArrowRight,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useForm } from "@tanstack/react-form";
import { registerValidate } from "@/common/validation/authValidate";
import FieldInfo from "@/components/FieldInfo";
import { useRegister } from "@/hooks/AuthHook";
import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterIllustration } from "@/components/auth/RegisterIllustration";

const GENDER_OPTIONS = [
  { value: "Laki-laki", label: "Laki-laki" },
  { value: "Perempuan", label: "Perempuan" },
];

export default function RegisterPage() {
  const { mutate: registerUser, isPending } = useRegister();
  const [showPassword, setShowPassword] = useState(false);
  const [genderOpen, setGenderOpen] = useState(false);
  const genderRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (genderRef.current && !genderRef.current.contains(e.target as Node)) {
        setGenderOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const form = useForm({
    defaultValues: {
      name: "",
      email: "",
      password: "",
      phone_number: "",
      date_of_birth: "",
      gender: "",
    },
    validators: {
      onChange: registerValidate,
    },
    onSubmit: async ({ value }) => {
      registerUser(value);
    },
  });

  return (
    <AuthShell
      mode="register"
      title="Buat Akun NutriOne"
      subtitleText="Sudah punya akun?"
      subtitleLinkLabel="Masuk di sini"
      subtitleLinkHref="/auth/login"
      illustrationNode={<RegisterIllustration />}
      leftHeadline={
        <>
          Mulai perjalanan{" "}
          <span className="rounded-lg bg-[#FFE766] px-1.5 py-0.5">
            Hidup Sehat
          </span>{" "}
          bersama{" "}
          <span className="rounded-lg bg-[#FFE766] px-1.5 py-0.5">
            NutriOne
          </span>{" "}
          hari ini!
        </>
      }
    >
      <form
        className="space-y-3.5"
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          form.handleSubmit();
        }}
      >
        {/* ROW 1: NAME + PHONE (Compact 2-column grid) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <form.Field name="name">
            {(field) => (
              <div className="space-y-1">
                <label className="block text-xs font-extrabold text-[#141413]">
                  Nama Lengkap
                </label>
                <div className="relative">
                  <UserRound className="pointer-events-none w-4 h-4 text-[#8C8980] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    className="h-10.5 w-full rounded-xl border border-[#DEDBD2] bg-[#FAF9F6] pl-9 pr-3 text-sm font-medium text-[#141413] placeholder:text-[#9A968E] focus:bg-white focus:border-[#141413] focus:outline-none focus:ring-2 focus:ring-[#FFE766] transition-all"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    placeholder="Budi Santoso"
                  />
                </div>
                <FieldInfo field={field} />
              </div>
            )}
          </form.Field>

          <form.Field name="phone_number">
            {(field) => (
              <div className="space-y-1">
                <label className="block text-xs font-extrabold text-[#141413]">
                  Nomor Telepon
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none w-4 h-4 text-[#8C8980] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    className="h-10.5 w-full rounded-xl border border-[#DEDBD2] bg-[#FAF9F6] pl-9 pr-3 text-sm font-medium text-[#141413] placeholder:text-[#9A968E] focus:bg-white focus:border-[#141413] focus:outline-none focus:ring-2 focus:ring-[#FFE766] transition-all"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    placeholder="08xxxxxxxxxx"
                  />
                </div>
                <FieldInfo field={field} />
              </div>
            )}
          </form.Field>
        </div>

        {/* ROW 2: EMAIL */}
        <form.Field name="email">
          {(field) => (
            <div className="space-y-1">
              <label className="block text-xs font-extrabold text-[#141413]">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none w-4 h-4 text-[#8C8980] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  className="h-10.5 w-full rounded-xl border border-[#DEDBD2] bg-[#FAF9F6] pl-9 pr-3 text-sm font-medium text-[#141413] placeholder:text-[#9A968E] focus:bg-white focus:border-[#141413] focus:outline-none focus:ring-2 focus:ring-[#FFE766] transition-all"
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="budi@gmail.com"
                />
              </div>
              <FieldInfo field={field} />
            </div>
          )}
        </form.Field>

        {/* ROW 3: PASSWORD */}
        <form.Field name="password">
          {(field) => (
            <div className="space-y-1">
              <label className="block text-xs font-extrabold text-[#141413]">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="pointer-events-none w-4 h-4 text-[#8C8980] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  className="h-10.5 w-full rounded-xl border border-[#DEDBD2] bg-[#FAF9F6] pl-9 pr-10 text-sm font-medium text-[#141413] placeholder:text-[#9A968E] focus:bg-white focus:border-[#141413] focus:outline-none focus:ring-2 focus:ring-[#FFE766] transition-all"
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="Minimal 6 karakter"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Sembunyikan sandi" : "Lihat sandi"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C8980] hover:text-[#141413] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <FieldInfo field={field} />
            </div>
          )}
        </form.Field>

        {/* ROW 4: DATE OF BIRTH + GENDER (Compact 2-column grid) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <form.Field name="date_of_birth">
            {(field) => (
              <div className="space-y-1">
                <label className="block text-xs font-extrabold text-[#141413]">
                  Tanggal Lahir
                </label>
                <div className="relative">
                  <Calendar className="pointer-events-none w-4 h-4 text-[#8C8980] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="date"
                    className="h-10.5 w-full rounded-xl border border-[#DEDBD2] bg-[#FAF9F6] pl-9 pr-3 text-sm font-medium text-[#141413] focus:bg-white focus:border-[#141413] focus:outline-none focus:ring-2 focus:ring-[#FFE766] transition-all"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                  />
                </div>
                <FieldInfo field={field} />
              </div>
            )}
          </form.Field>

          <form.Field name="gender">
            {(field) => (
              <div className="space-y-1 relative" ref={genderRef}>
                <label className="block text-xs font-extrabold text-[#141413]">
                  Jenis Kelamin
                </label>
                <button
                  type="button"
                  onClick={() => setGenderOpen((v) => !v)}
                  className={`flex h-10.5 w-full items-center justify-between rounded-xl border px-3.5 text-sm font-medium transition-all cursor-pointer ${
                    genderOpen
                      ? "border-[#141413] bg-white ring-2 ring-[#FFE766]"
                      : "border-[#DEDBD2] bg-[#FAF9F6] hover:border-[#141413]/40"
                  } ${field.state.value ? "text-[#141413]" : "text-[#9A968E]"}`}
                >
                  <span className="truncate">
                    {field.state.value || "Pilih jenis kelamin"}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#8C8980] transition-transform ${
                      genderOpen ? "rotate-180 text-[#141413]" : ""
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {genderOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.14 }}
                      className="absolute left-0 right-0 mt-1.5 z-30 rounded-2xl border border-border bg-white p-1.5 shadow-[0_12px_28px_rgba(20,20,19,0.14)]"
                    >
                      {GENDER_OPTIONS.map((opt) => {
                        const active = field.state.value === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              field.handleChange(opt.value);
                              field.handleBlur();
                              setGenderOpen(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                              active
                                ? "bg-[#FFE766] text-[#141413]"
                                : "text-[#141413] hover:bg-[#F6F6F3]"
                            }`}
                          >
                            <span>{opt.label}</span>
                            {active && (
                              <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                            )}
                          </button>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
                <FieldInfo field={field} />
              </div>
            )}
          </form.Field>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="mt-2 inline-flex h-11.5 w-full items-center justify-center gap-2 rounded-xl bg-[#141413] hover:bg-[#2A2A28] text-sm font-extrabold text-white shadow-[0_8px_20px_rgba(20,20,19,0.16)] transition-all hover:-translate-y-0.5 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-[#FFE766]" />
              Mendaftar...
            </>
          ) : (
            <>
              Daftar Sekarang
              <ArrowRight className="h-4 w-4 text-[#FFE766]" strokeWidth={2.5} />
            </>
          )}
        </button>
      </form>
    </AuthShell>
  );
}
