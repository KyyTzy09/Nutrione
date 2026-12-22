"use client";

import React, { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  Users,
  Upload,
  ArrowLeft,
  Loader2,
  ImagePlus,
  CheckCircle2,
  Link2,
  ShieldAlert,
} from "lucide-react";
import toast from "react-hot-toast";

import { useCreateFamily } from "@/hooks/useFamily";
import { useProfile } from "@/hooks/useProfile";

export default function AddFamilyPage() {
  const router = useRouter();
  const { mutate, isPending } = useCreateFamily();
  const { useCurrentProfile } = useProfile();
  const { data: profile, isLoading: loadingProfile } = useCurrentProfile();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const userAge = useMemo(() => {
    const dob = profile?.date_of_birth;
    if (!dob) return null;
    const birth = new Date(dob);
    if (Number.isNaN(birth.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birth.getDate())
    ) {
      age--;
    }
    return age;
  }, [profile?.date_of_birth]);

  const isUnderAge = userAge !== null && userAge < 17;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [avatar, setAvatar] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const applyFile = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Pilih file gambar (JPG, PNG, atau WebP)");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran gambar maksimal 5 MB");
      return;
    }
    setAvatar(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    applyFile(e.target.files?.[0]);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    applyFile(e.dataTransfer.files?.[0]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Nama keluarga wajib diisi");
      return;
    }
    if (!avatar) {
      toast.error("Unggah foto grup keluarga terlebih dahulu");
      return;
    }

    mutate(
      {
        name: name.trim(),
        description: description.trim(),
        familyAvatar: avatar,
      },
      {
        onSuccess: () => {
          router.push("/dashboard/parentalmode");
        },
        onError: (err: unknown) => {
          const msg =
            (err as { response?: { data?: { message?: string } } })?.response
              ?.data?.message || "Gagal membuat grup keluarga";
          toast.error(msg);
        },
      }
    );
  };

  if (loadingProfile) {
    return (
      <div className="max-w-2xl mx-auto pt-3 space-y-6">
        <div className="h-9 w-48 rounded-xl bg-white border border-border animate-pulse" />
        <div className="h-72 rounded-3xl bg-white border border-border animate-pulse" />
      </div>
    );
  }

  if (isUnderAge) {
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
          className="rounded-3xl bg-white border border-border p-8 sm:p-10 shadow-[0_10px_30px_rgba(20,20,19,0.06)] flex flex-col items-center text-center"
        >
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-[#FFE766] border border-[#F0D75A] text-[#141413]">
            <ShieldAlert className="h-8 w-8" strokeWidth={2.2} />
          </div>
          <h1 className="text-2xl font-extrabold text-[#141413] tracking-tight">
            Khusus Pengguna Berusia 17 Tahun ke Atas
          </h1>
          <p className="mt-2 text-sm text-muted-foreground max-w-md leading-relaxed">
            Saat ini akunmu belum memenuhi batas usia untuk membuat grup
            keluarga sendiri. Kamu tetap bisa bergabung ke grup keluarga
            menggunakan kode atau link undangan dari orang tua.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => router.push("/dashboard/parentalmode/join")}
              className="inline-flex h-11 items-center gap-2 rounded-2xl bg-[#FFE766] border border-[#F0D75A] hover:bg-[#F5D63D] px-6 text-sm font-extrabold text-[#141413] transition-colors cursor-pointer"
            >
              <Link2 className="h-4 w-4" strokeWidth={2.4} />
              Gabung dengan Keluarga
            </button>
          </div>
        </motion.section>
      </div>
    );
  }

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
        {/* Solid Charcoal Header */}
        <div className="bg-[#141413] text-white p-6 sm:p-8 flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#FFE766] text-[#141413]">
            <Users className="h-7 w-7" strokeWidth={2.3} />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              Buat Grup Keluarga
            </h1>
            <p className="mt-1 text-sm text-white/75">
              Kamu akan terdaftar sebagai Orang Tua dan dapat mengundang anggota
              melalui link khusus.
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
          {/* Drag-and-drop Avatar Upload */}
          <div className="space-y-2">
            <label className="block text-xs font-extrabold text-[#141413]">
              Foto Grup Keluarga <span className="text-[#B91C1C]">*</span>
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`rounded-2xl border-2 border-dashed p-5 transition-colors cursor-pointer flex flex-col sm:flex-row items-center gap-5 ${
                isDragging
                  ? "border-[#141413] bg-[#FFE766]/20"
                  : "border-border bg-[#F6F6F3]/70 hover:border-[#141413]/40"
              }`}
            >
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Preview foto keluarga"
                  className="h-20 w-20 shrink-0 rounded-2xl object-cover border border-border shadow-xs"
                />
              ) : (
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-white border border-border text-[#141413]">
                  <ImagePlus className="h-7 w-7" strokeWidth={2} />
                </div>
              )}

              <div className="text-center sm:text-left space-y-1 flex-1">
                <p className="text-sm font-extrabold text-[#141413]">
                  {avatar ? avatar.name : "Tarik & lepas foto atau klik untuk memilih"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Format JPG, PNG, atau WebP (maksimal 5 MB)
                </p>
                <span className="inline-flex items-center gap-1.5 mt-1 rounded-xl bg-white border border-border px-3 py-1.5 text-xs font-bold text-[#141413]">
                  <Upload className="h-3.5 w-3.5" />
                  {previewUrl ? "Ganti Foto" : "Pilih Foto"}
                </span>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>

          {/* Name Input */}
          <div className="space-y-2">
            <label
              htmlFor="family-name"
              className="block text-xs font-extrabold text-[#141413]"
            >
              Nama Keluarga <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="family-name"
              type="text"
              maxLength={25}
              placeholder="Contoh: Keluarga Santoso"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="h-11 w-full rounded-2xl border border-border bg-[#F6F6F3] px-4 text-sm font-semibold text-[#141413] placeholder:font-normal placeholder:text-muted-foreground focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#141413]/20 transition-colors"
            />
            <p className="text-[11px] text-muted-foreground">
              Maksimal 25 karakter ({name.length}/25)
            </p>
          </div>

          {/* Description Input */}
          <div className="space-y-2">
            <label
              htmlFor="family-desc"
              className="block text-xs font-extrabold text-[#141413]"
            >
              Deskripsi Singkat
            </label>
            <textarea
              id="family-desc"
              rows={3}
              placeholder="Contoh: Pemantauan kalori dan gizi harian keluarga di rumah."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-2xl border border-border bg-[#F6F6F3] p-4 text-sm text-[#141413] placeholder:text-muted-foreground focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#141413]/20 transition-colors resize-none"
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isPending}
            className="w-full inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#FFE766] border border-[#F0D75A] hover:bg-[#F5D63D] px-6 text-sm font-extrabold text-[#141413] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Membuat Grup Keluarga...
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" strokeWidth={2.4} />
                Buat Grup Keluarga
              </>
            )}
          </button>
        </form>
      </motion.section>
    </div>
  );
}
