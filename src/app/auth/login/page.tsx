"use client";

import React, { useState } from "react";
import { Mail, Lock, Eye, EyeOff, Loader2, ArrowRight } from "lucide-react";
import { useLogin } from "@/hooks/AuthHook";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginScanIllustration } from "@/components/auth/LoginScanIllustration";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { mutate: login, isPending: loading } = useLogin(setError);

  function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    login({ email, password });
  }

  return (
    <AuthShell
      mode="login"
      title="Hai, selamat datang kembali"
      subtitleText="Baru di NutriOne?"
      subtitleLinkLabel="Daftar Gratis"
      subtitleLinkHref="/auth/register"
      illustrationNode={<LoginScanIllustration />}
      leftHeadline={
        <>
          Pantau{" "}
          <span className="rounded-lg bg-[#FFE766] px-1.5 py-0.5">Nutrisi</span>{" "}
          dan{" "}
          <span className="rounded-lg bg-[#FFE766] px-1.5 py-0.5">
            Kesehatan
          </span>{" "}
          harianmu lebih mudah!
        </>
      }
    >
      <form className="space-y-4" onSubmit={handleLogin}>
        {/* EMAIL */}
        <div className="space-y-1.5">
          <label
            htmlFor="login-email"
            className="block text-xs font-extrabold text-[#141413]"
          >
            Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none w-4 h-4 text-[#8C8980] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#DEDBD2] bg-[#FAF9F6] pl-10 pr-3.5 text-sm font-medium text-[#141413] placeholder:text-[#9A968E] focus:bg-white focus:border-[#141413] focus:outline-none focus:ring-2 focus:ring-[#FFE766] transition-all"
              placeholder="Contoh: budi@gmail.com"
              required
            />
          </div>
        </div>

        {/* PASSWORD */}
        <div className="space-y-1.5">
          <label
            htmlFor="login-password"
            className="block text-xs font-extrabold text-[#141413]"
          >
            Kata Sandi
          </label>
          <div className="relative">
            <Lock className="pointer-events-none w-4 h-4 text-[#8C8980] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#DEDBD2] bg-[#FAF9F6] pl-10 pr-10 text-sm font-medium text-[#141413] placeholder:text-[#9A968E] focus:bg-white focus:border-[#141413] focus:outline-none focus:ring-2 focus:ring-[#FFE766] transition-all"
              placeholder="Masukkan kata sandi kamu"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Sembunyikan sandi" : "Lihat sandi"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C8980] hover:text-[#141413] transition-colors cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-[#B91C1C]/25 bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-bold text-[#B91C1C]">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#FFE766] border border-[#F0D75A] hover:bg-[#F5D63D] text-sm font-extrabold text-[#141413] shadow-[0_8px_20px_rgba(20,20,19,0.08)] transition-all hover:-translate-y-0.5 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Memproses...
            </>
          ) : (
            <>
              Masuk
              <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
            </>
          )}
        </button>

        <p className="pt-2 text-center text-[11px] text-[#7D7971] leading-relaxed">
          Dengan melanjutkan, kamu menyetujui penggunaan layanan NutriOne untuk
          pemantauan nutrisi & edukasi kesehatan harian.
        </p>
      </form>
    </AuthShell>
  );
}
