'use client';

import React from "react";
import { Users, Settings } from "lucide-react";
import { FamilyMemberDto } from "@/common/dto/memberDto";

interface Props {
  member?: FamilyMemberDto & {
    name: string;
  };
}

export const PantauKeluarga: React.FC<Props> = ({ member }) => {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
            <Users className="w-5 h-5 text-yellow-600" />
          </div>
          <h3 className="text-base font-bold text-gray-900">
            Pantau Keluarga
          </h3>
        </div>

        <button
          type="button"
          aria-label="Pengaturan"
          className="w-8 h-8 hover:bg-gray-100 rounded-lg flex items-center justify-center transition-colors"
        >
          <Settings className="w-4 h-4 text-gray-600" />
        </button>
      </div>

      {/* Empty State */}
      {!member && (
        <div className="text-center py-8">
          <p className="text-sm font-medium text-gray-500">
            Belum ada keluarga
          </p>
          <p className="text-xs text-gray-400 mt-1">
            Tambahkan anggota keluarga untuk mulai memantau
          </p>
        </div>
      )}

      {/* Single Member */}
      {member && (
        <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
          <p className="text-sm font-semibold text-gray-900 truncate">
        {member?.name} - {member?.Role}
          </p>
        </div>
      )}
    </div>
  );
};
