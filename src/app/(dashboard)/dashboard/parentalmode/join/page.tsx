"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowLeft,
  Users,
  ShieldCheck,
  UserRound,
  Link2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  CalendarClock,
} from "lucide-react";

import {
  useJoinFamilyByCode,
  usePreviewFamilyInvite,
} from "@/hooks/useFamily";

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return "-";
  }
}

function JoinFamilyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCode = (searchParams.get("code") || "").trim().toUpperCase();

  const [inputCode, setInputCode] = useState(initialCode);
  const [activeCode, setActiveCode] = useState(initialCode);

  useEffect(() => {
    if (initialCode) {
      setInputCode(initialCode);
      setActiveCode(initialCode);
    }
  }, [initialCode]);

  const {
    data: previewResp,
    isLoading: loadingPreview,
    isError: previewError,
  } = usePreviewFamilyInvite(activeCode);

  const joinFamily = useJoinFamilyByCode();
  const invite = previewResp?.data;

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = inputCode.trim().toUpperCase();
    if (!clean) return;
    setActiveCode(clean);
  };

  const handleJoin = () => {
    if (!invite?.code) return;
    joinFamily.mutate(invite.code, {
      onSuccess: () => {
        router.push("/dashboard/parentalmode");
      },
    });
  };

  const isUsed = Boolean(invite) && invite!.used_count >= 1;
  const isInvalid =
    Boolean(invite) && (!invite!.is_active || invite!.is_expired || isUsed);

  return (
    <div className="max-w-2xl mx-auto pt-3 space-y-6">
      <button
        type="button"
        onClick={() => router.push("/dashboard/parentalmode")}
        className="inline-flex items-center gap-2 rounded-xl bg-white border border-border px-3.5 py-2 text-xs font-bold text-[#141413] hover:bg-[#F6F6F3] transition-colors cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Kembali ke Mode Keluarga
      </button>

      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="rounded-3xl bg-white border border-border shadow-[0_10px_30px_rgba(20,20,19,0.06)] overflow-hidden"
      >
        {/* Top Charcoal Header */}
        <div className="bg-[#141413] text-white p-6 sm:p-8 flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#FFE766] text-[#141413]">
            <Link2 className="h-7 w-7" strokeWidth={2.3} />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              Gabung ke Keluarga
            </h1>
            <p className="mt-1 text-sm text-white/75">
              Masukkan kode undangan atau konfirmasi link undangan yang kamu
              terima.
            </p>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Code Lookup Form */}
          <form onSubmit={handleLookup} className="space-y-2">
            <label
              htmlFor="family-code"
              className="block text-xs font-extrabold text-[#141413]"
            >
              Kode Undangan Keluarga
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="family-code"
                type="text"
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value.toUpperCase())}
                placeholder="Contoh: NTR-8K2P9A"
                className="h-11 flex-1 rounded-2xl border border-border bg-[#F6F6F3] px-4 font-mono text-sm font-bold text-[#141413] placeholder:font-sans placeholder:font-normal placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#141413]/20"
              />
              <button
                type="submit"
                className="inline-flex h-11 items-center justify-center rounded-2xl bg-[#141413] hover:bg-[#2A2A28] px-5 text-sm font-extrabold text-white transition-colors cursor-pointer"
              >
                Periksa Kode
              </button>
            </div>
          </form>

          {/* Preview Result */}
          {loadingPreview && activeCode && (
            <div className="rounded-2xl bg-[#F6F6F3] p-6 flex items-center justify-center gap-2.5 text-sm font-semibold text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-[#141413]" />
              Memeriksa kode undangan...
            </div>
          )}

          {!loadingPreview && activeCode && previewError && (
            <div className="rounded-2xl border border-[#B91C1C]/25 bg-[#FEF2F2] p-5 flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-[#B91C1C] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-extrabold text-[#B91C1C]">
                  Kode Undangan Tidak Ditemukan
                </p>
                <p className="mt-0.5 text-xs text-[#7F1D1D]">
                  Pastikan kode yang kamu masukkan benar atau minta link baru
                  dari Orang Tua di grup keluarga.
                </p>
              </div>
            </div>
          )}

          {!loadingPreview && invite && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-border bg-[#F6F6F3] p-5 space-y-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#141413] text-[#FFE766]">
                    <Users className="h-6 w-6" strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-lg font-extrabold text-[#141413] truncate">
                      {invite.family_name}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {invite.member_count} anggota sudah tergabung
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold ${
                    invite.role === "PARENT"
                      ? "bg-[#141413] text-[#FFE766]"
                      : "bg-[#FFE766] text-[#141413]"
                  }`}
                >
                  {invite.role === "PARENT" ? (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  ) : (
                    <UserRound className="h-3.5 w-3.5" />
                  )}
                  {invite.role === "PARENT" ? "Orang Tua" : "Anak"}
                </span>
              </div>

              {invite.family_desc && (
                <p className="text-sm text-[#141413]/80 leading-relaxed">
                  {invite.family_desc}
                </p>
              )}

              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <CalendarClock className="h-4 w-4 text-[#141413]" />
                <span>Berlaku sampai {formatDate(invite.expires_at)}</span>
              </div>

              {isInvalid ? (
                <div className="rounded-xl bg-[#FEF2F2] border border-[#B91C1C]/25 p-3.5 text-xs font-bold text-[#B91C1C]">
                  {isUsed
                    ? "Link undangan ini sudah pernah digunakan (1x pakai). Minta link undangan baru dari Orang Tua."
                    : "Link undangan ini sudah tidak aktif atau kedaluwarsa. Minta link undangan baru dari Orang Tua."}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={joinFamily.isPending}
                  onClick={handleJoin}
                  className="w-full inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#FFE766] border border-[#F0D75A] hover:bg-[#F5D63D] px-6 text-sm font-extrabold text-[#141413] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {joinFamily.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" strokeWidth={2.4} />
                  )}
                  Gabung sebagai{" "}
                  {invite.role === "PARENT" ? "Orang Tua" : "Anak"}
                </button>
              )}
            </motion.div>
          )}
        </div>
      </motion.section>
    </div>
  );
}

export default function JoinFamilyPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-2xl mx-auto pt-3">
          <div className="h-72 rounded-3xl bg-white border border-border animate-pulse" />
        </div>
      }
    >
      <JoinFamilyContent />
    </Suspense>
  );
}
