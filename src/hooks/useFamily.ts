"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CreateFamilyRequestDto,
  UpdateFamilyAvatarDto,
} from "@/common/dto/familyDto";
import toast from "react-hot-toast";
import { FamilyInviteRole, familyService } from "@/services/FamilyService";

export const useGetFamily = () => {
  return useQuery({
    queryKey: ["family"],
    queryFn: async () => await familyService.getFamilies(),
    retry: false,
    staleTime: 30_000,
  });
};

export const useCreateFamily = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["createFamily"],
    mutationFn: (dto: CreateFamilyRequestDto) =>
      familyService.createNewFamily(dto),
    onSuccess: () => {
      toast.success("Keluarga berhasil dibuat");
      queryClient.invalidateQueries({ queryKey: ["family"] });
    },
  });
};

export const useUpdateFamily = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["updateFamily"],
    mutationFn: ({
      id,
      name,
      description,
    }: {
      id: string;
      name: string;
      description: string;
    }) => familyService.updateFamily(id, { name, description }),
    onSuccess: () => {
      toast.success("Data keluarga berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: ["family"] });
    },
    onError: () => {
      toast.error("Gagal memperbarui data keluarga");
    },
  });
};

export const useUpdateAvatar = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["updateFamilyAvatar"],
    mutationFn: (dto: UpdateFamilyAvatarDto) =>
      familyService.updateFamilyAvatar(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["family"] });
    },
  });
};

export const useDeleteFamily = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["deleteFamily"],
    mutationFn: (id: string) => familyService.deleteFamily(id),
    onSuccess: () => {
      toast.success("Grup keluarga berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: ["family"] });
      queryClient.invalidateQueries({ queryKey: ["familyMembers"] });
    },
    onError: () => {
      toast.error("Gagal menghapus grup keluarga");
    },
  });
};

export const useGetFamilyInvites = (familyId?: string) => {
  return useQuery({
    queryKey: ["familyInvites", familyId],
    queryFn: () => familyService.getFamilyInvites(familyId!),
    enabled: Boolean(familyId),
    retry: false,
    staleTime: 15_000,
  });
};

export const useCreateFamilyInvite = (familyId?: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["createFamilyInvite", familyId],
    mutationFn: (role: FamilyInviteRole) =>
      familyService.createFamilyInvite(familyId!, role),
    onSuccess: () => {
      toast.success("Link undangan berhasil dibuat");
      queryClient.invalidateQueries({ queryKey: ["familyInvites", familyId] });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Gagal membuat link undangan";
      toast.error(msg);
    },
  });
};

export const useRevokeFamilyInvite = (familyId?: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["revokeFamilyInvite", familyId],
    mutationFn: (inviteId: string) =>
      familyService.revokeFamilyInvite(familyId!, inviteId),
    onSuccess: () => {
      toast.success("Link undangan dinonaktifkan");
      queryClient.invalidateQueries({ queryKey: ["familyInvites", familyId] });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Gagal menonaktifkan link";
      toast.error(msg);
    },
  });
};

export const useSendFamilyInviteWA = (familyId?: string) => {
  return useMutation({
    mutationKey: ["sendFamilyInviteWA", familyId],
    mutationFn: ({
      inviteId,
      phoneNumber,
    }: {
      inviteId: string;
      phoneNumber: string;
    }) => familyService.sendFamilyInviteWA(familyId!, inviteId, phoneNumber),
    onSuccess: () => {
      toast.success("Undangan berhasil dikirim ke WhatsApp!");
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Gagal mengirim undangan via WhatsApp";
      toast.error(msg);
    },
  });
};

export const usePreviewFamilyInvite = (code?: string) => {
  const cleanCode = code?.trim().toUpperCase() || "";
  return useQuery({
    queryKey: ["previewFamilyInvite", cleanCode],
    queryFn: () => familyService.previewFamilyInvite(cleanCode),
    enabled: cleanCode.length >= 4,
    retry: false,
  });
};

export const useJoinFamilyByCode = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["joinFamilyByCode"],
    mutationFn: (code: string) => familyService.joinFamilyByCode(code),
    onSuccess: () => {
      toast.success("Berhasil bergabung ke keluarga!");
      queryClient.invalidateQueries({ queryKey: ["family"] });
      queryClient.invalidateQueries({ queryKey: ["familyMembers"] });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Gagal bergabung ke keluarga";
      toast.error(msg);
    },
  });
};
