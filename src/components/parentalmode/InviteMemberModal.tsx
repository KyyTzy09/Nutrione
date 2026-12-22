"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  X,
  Link2,
  Copy,
  Check,
  Send,
  Trash2,
  ShieldCheck,
  UserRound,
  Share2,
  Loader2,
  Plus,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  useCreateFamilyInvite,
  useGetFamilyInvites,
  useRevokeFamilyInvite,
  useSendFamilyInviteWA,
} from "@/hooks/useFamily";
import { FamilyInvite, FamilyInviteRole } from "@/services/FamilyService";

interface InviteMemberModalProps {
  open: boolean;
  onClose: () => void;
  familyId?: string;
  familyName: string;
  isMock?: boolean;
}

function formatExpiry(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "-";
  }
}

function randomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "NTR-";
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function InviteMemberModal({
  open,
  onClose,
  familyId,
  familyName,
  isMock = false,
}: InviteMemberModalProps) {
  const [selectedRole, setSelectedRole] = useState<FamilyInviteRole>("CHILD");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [waTargetInviteId, setWaTargetInviteId] = useState<string | null>(null);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [mockInvites, setMockInvites] = useState<FamilyInvite[]>([
    {
      id: "mock-inv-1",
      family_id: "mock-family",
      family_name: familyName,
      family_desc: "",
      member_count: 5,
      code: "NTR-8K2P9A",
      role: "CHILD",
      invite_url:
        typeof window !== "undefined"
          ? `${window.location.origin}/dashboard/parentalmode/join?code=NTR-8K2P9A`
          : "http://localhost:3000/dashboard/parentalmode/join?code=NTR-8K2P9A",
      used_count: 1,
      is_active: true,
      is_expired: false,
      expires_at: new Date(Date.now() + 7 * 86400_000).toISOString(),
      created_at: new Date().toISOString(),
    },
  ]);

  const { data: realInvitesResp, isLoading: loadingInvites } =
    useGetFamilyInvites(!isMock ? familyId : undefined);
  const createInvite = useCreateFamilyInvite(familyId);
  const revokeInvite = useRevokeFamilyInvite(familyId);
  const sendInviteWA = useSendFamilyInviteWA(familyId);

  const invites: FamilyInvite[] = useMemo(() => {
    if (isMock) return mockInvites;
    return Array.isArray(realInvitesResp?.data) ? realInvitesResp.data : [];
  }, [isMock, mockInvites, realInvitesResp]);

  const handleGenerate = () => {
    if (isMock) {
      const code = randomCode();
      const origin =
        typeof window !== "undefined"
          ? window.location.origin
          : "http://localhost:3000";
      const created: FamilyInvite = {
        id: `mock-inv-${Date.now()}`,
        family_id: "mock-family",
        family_name: familyName,
        family_desc: "",
        member_count: 5,
        code,
        role: selectedRole,
        invite_url: `${origin}/dashboard/parentalmode/join?code=${code}`,
        used_count: 0,
        is_active: true,
        is_expired: false,
        expires_at: new Date(Date.now() + 7 * 86400_000).toISOString(),
        created_at: new Date().toISOString(),
      };
      setMockInvites((prev) => [created, ...prev]);
      toast.success(
        `Link undangan ${selectedRole === "PARENT" ? "Orang Tua" : "Anak"} dibuat (contoh)`
      );
      return;
    }

    if (!familyId) return;
    createInvite.mutate(selectedRole);
  };

  const handleCopy = async (inv: FamilyInvite) => {
    try {
      await navigator.clipboard.writeText(inv.invite_url);
      setCopiedId(inv.id);
      toast.success("Link undangan disalin");
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast.error("Gagal menyalin link");
    }
  };

  const handleShareWhatsAppLink = (inv: FamilyInvite) => {
    const roleLabel = inv.role === "PARENT" ? "Orang Tua" : "Anak";
    const text = `Halo! Kamu diundang bergabung ke ${familyName} di NutriOne sebagai ${roleLabel}.\n\nKlik link berikut untuk bergabung:\n${inv.invite_url}\n\nAtau masukkan kode: ${inv.code}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handleSendFonnte = (inv: FamilyInvite) => {
    const cleanPhone = phoneNumber.trim();
    if (!cleanPhone) {
      toast.error("Masukkan nomor WhatsApp tujuan");
      return;
    }
    if (isMock) {
      toast.success(`Simulasi kirim WA Fonnte ke ${cleanPhone} berhasil`);
      setPhoneNumber("");
      setWaTargetInviteId(null);
      return;
    }
    sendInviteWA.mutate(
      { inviteId: inv.id, phoneNumber: cleanPhone },
      {
        onSuccess: () => {
          setPhoneNumber("");
          setWaTargetInviteId(null);
        },
      }
    );
  };

  const handleRevoke = (invId: string) => {
    if (isMock) {
      setMockInvites((prev) => prev.filter((item) => item.id !== invId));
      toast.success("Link undangan dinonaktifkan");
      return;
    }
    revokeInvite.mutate(invId);
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#141413]/45 backdrop-blur-[1px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="relative z-10 w-full max-w-xl max-h-[88vh] overflow-y-auto chat-scrollbar rounded-3xl bg-white border border-border p-6 shadow-2xl space-y-6"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFE766] border border-[#F0D75A] text-[#141413]">
                  <Link2 className="h-5 w-5" strokeWidth={2.3} />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-[#141413] tracking-tight">
                    Undang Anggota Keluarga
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Buat link undangan sesuai peran lalu salin atau kirim lewat
                    WhatsApp.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup modal undangan"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F6F6F3] hover:bg-[#ECECE8] text-[#141413] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Role Selector + Generate CTA */}
            <div className="rounded-2xl bg-[#F6F6F3] p-4 space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-extrabold text-[#141413]">
                  Pilih Peran untuk Link Undangan
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedRole("CHILD")}
                    className={`flex items-start gap-3 rounded-2xl p-3.5 text-left border transition-all cursor-pointer ${
                      selectedRole === "CHILD"
                        ? "bg-[#141413] text-white border-[#141413] shadow-sm"
                        : "bg-white text-[#141413] border-border hover:border-[#141413]/30"
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        selectedRole === "CHILD"
                          ? "bg-[#FFE766] text-[#141413]"
                          : "bg-[#F6F6F3] text-[#141413]"
                      }`}
                    >
                      <UserRound className="h-4 w-4" strokeWidth={2.3} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold">Anak</p>
                      <p
                        className={`text-[11px] leading-snug mt-0.5 ${
                          selectedRole === "CHILD"
                            ? "text-white/70"
                            : "text-muted-foreground"
                        }`}
                      >
                        Anggota yang asupan kalorinya dipantau keluarga.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedRole("PARENT")}
                    className={`flex items-start gap-3 rounded-2xl p-3.5 text-left border transition-all cursor-pointer ${
                      selectedRole === "PARENT"
                        ? "bg-[#141413] text-white border-[#141413] shadow-sm"
                        : "bg-white text-[#141413] border-border hover:border-[#141413]/30"
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        selectedRole === "PARENT"
                          ? "bg-[#FFE766] text-[#141413]"
                          : "bg-[#F6F6F3] text-[#141413]"
                      }`}
                    >
                      <ShieldCheck className="h-4 w-4" strokeWidth={2.3} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold">Orang Tua</p>
                      <p
                        className={`text-[11px] leading-snug mt-0.5 ${
                          selectedRole === "PARENT"
                            ? "text-white/70"
                            : "text-muted-foreground"
                        }`}
                      >
                        Dapat memantau semua anggota dan mengelola undangan.
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={createInvite.isPending}
                onClick={handleGenerate}
                className="w-full inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#FFE766] border border-[#F0D75A] hover:bg-[#F5D63D] px-5 text-sm font-extrabold text-[#141413] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {createInvite.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" strokeWidth={2.5} />
                )}
                Buat Link Undangan ({selectedRole === "PARENT" ? "Orang Tua" : "Anak"})
              </button>
            </div>

            {/* Active Invites List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#141413]">
                  Link Undangan Aktif
                </h3>
                <p className="text-xs text-muted-foreground">
                  1x pakai · Berlaku 7 hari
                </p>
              </div>

              {loadingInvites && !isMock ? (
                <div className="h-24 rounded-2xl bg-[#F6F6F3] animate-pulse" />
              ) : invites.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border p-6 text-center">
                  <p className="text-sm font-bold text-[#141413]">
                    Belum ada link undangan aktif
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Pilih peran di atas lalu klik tombol buat link undangan.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {invites.map((inv) => {
                    const isParent = inv.role === "PARENT";
                    const isWaOpen = waTargetInviteId === inv.id;

                    return (
                      <div
                        key={inv.id}
                        className="rounded-2xl border border-border bg-white p-4 shadow-xs space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2">
                              <span
                                className={`inline-flex items-center rounded-lg px-2.5 py-0.5 text-[11px] font-extrabold ${
                                  isParent
                                    ? "bg-[#141413] text-[#FFE766]"
                                    : "bg-[#FFE766] text-[#141413]"
                                }`}
                              >
                                {isParent ? "Orang Tua" : "Anak"}
                              </span>
                              <span className="font-mono text-sm font-extrabold text-[#141413] tracking-wider">
                                {inv.code}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground truncate">
                              {inv.invite_url}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              1x pakai · Berlaku hingga {formatExpiry(inv.expires_at)}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRevoke(inv.id)}
                            aria-label="Nonaktifkan link"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F6F6F3] text-muted-foreground hover:bg-[#B91C1C] hover:text-white transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Action buttons */}
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopy(inv)}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#F6F6F3] hover:bg-[#ECECE8] px-3 text-xs font-bold text-[#141413] transition-colors cursor-pointer"
                          >
                            {copiedId === inv.id ? (
                              <Check className="h-3.5 w-3.5 text-[#15803D]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            {copiedId === inv.id ? "Tersalin" : "Salin Link"}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleShareWhatsAppLink(inv)}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#F6F6F3] hover:bg-[#ECECE8] px-3 text-xs font-bold text-[#141413] transition-colors cursor-pointer"
                          >
                            <Share2 className="h-3.5 w-3.5" />
                            Bagikan WA
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setWaTargetInviteId(isWaOpen ? null : inv.id)
                            }
                            className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-colors cursor-pointer ${
                              isWaOpen
                                ? "bg-[#141413] text-white"
                                : "bg-[#FFE766] text-[#141413] hover:bg-[#F5D63D]"
                            }`}
                          >
                            <Send className="h-3.5 w-3.5" />
                            Kirim via Fonnte
                          </button>
                        </div>

                        {/* Inline Fonnte WA input */}
                        <AnimatePresence>
                          {isWaOpen && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="pt-2 border-t border-border/70 flex flex-col sm:flex-row gap-2">
                                <input
                                  type="tel"
                                  value={phoneNumber}
                                  onChange={(e) =>
                                    setPhoneNumber(e.target.value)
                                  }
                                  placeholder="Nomor WhatsApp (cth: 081234567890)"
                                  className="h-10 flex-1 rounded-xl border border-border bg-[#F6F6F3] px-3.5 text-sm text-[#141413] placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#141413]/20"
                                />
                                <button
                                  type="button"
                                  disabled={sendInviteWA.isPending}
                                  onClick={() => handleSendFonnte(inv)}
                                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#141413] hover:bg-[#2A2A28] px-4 text-xs font-extrabold text-white transition-colors disabled:opacity-60 cursor-pointer"
                                >
                                  {sendInviteWA.isPending ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <Send className="h-3.5 w-3.5" />
                                  )}
                                  Kirim Undangan
                                </button>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
