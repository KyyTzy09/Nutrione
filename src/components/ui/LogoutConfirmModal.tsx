"use client";

import React from "react";
import { AnimatePresence, motion } from "motion/react";
import { LogOut, X } from "lucide-react";

interface LogoutConfirmModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function LogoutConfirmModal({
  open,
  onCancel,
  onConfirm,
}: LogoutConfirmModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onCancel}
            className="absolute inset-0 bg-[#141413]/50 backdrop-blur-[1px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="relative z-10 w-full max-w-sm rounded-3xl bg-white border border-border p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FEF2F2] border border-[#B91C1C]/20 text-[#B91C1C]">
                  <LogOut className="h-5 w-5" strokeWidth={2.2} />
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-[#141413]">
                    Keluar dari Akun?
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Kamu perlu masuk kembali untuk mengakses data NutriOne.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onCancel}
                aria-label="Tutup dialog"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F6F6F3] hover:bg-[#ECECE8] text-[#141413] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex h-10 items-center justify-center rounded-2xl bg-[#F6F6F3] hover:bg-[#ECECE8] px-4 text-xs font-bold text-[#141413] transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-2xl bg-[#B91C1C] hover:bg-[#991B1B] px-5 text-xs font-extrabold text-white transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Ya, Keluar
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
