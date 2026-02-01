'use client';

import React from 'react';
import { Trash2 } from 'lucide-react';
import { useDeleteFamilyMember } from '@/hooks/useMember';
import { FamilyMemberDto } from '@/common/dto/memberDto';

import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from '@/components/ui/alert-dialog';

interface Props {
  member: FamilyMemberDto & {
    name: string;
  };
}

export const FamilyMemberCard: React.FC<Props> = ({ member }) => {
  const { mutate: deleteMember, isPending } = useDeleteFamilyMember();

  const handleDelete = () => {
    deleteMember({
      memberID: member.ID,
      familyID: member.FamilyID,
    });
  };

  return (
    <div className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition">
      {/* Nama Member */}
      <p className="text-sm font-semibold text-gray-900 truncate">
  {member?.UserID} - {member?.Role}
</p>


      {/* Delete with Confirm */}
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <button
            title="Hapus member"
            className="p-2 rounded-lg text-red-600 hover:bg-red-50 transition"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </AlertDialogTrigger>

        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Hapus anggota keluarga?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Anggota <span className="font-semibold">{member?.name}</span> akan
              dihapus dari keluarga ini. Tindakan ini tidak bisa dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isPending}
              className="bg-red-600 hover:bg-red-700"
            >
              {isPending ? 'Menghapus...' : 'Hapus'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
