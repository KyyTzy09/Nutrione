"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { profileService } from "@/services/ProfileService";
import {
  UpdateProfileDto,
  UploadAvatarDto,
} from "@/common/dto/profileDto";
import { ApiResponse } from "@/common/dto/ai/apiResponse";
import { ProfileModel } from "@/common/model/profile";
import toast from "react-hot-toast";

export const useProfile = () => {
  const queryClient = useQueryClient();

  const useCurrentProfile = () => {
    return useQuery<ProfileModel>({
      queryKey: ["profile"],
      queryFn: async () => {
        const res = (await profileService.getProfile()) as ApiResponse<ProfileModel>;
        return res.data;
      },
      retry: false,
      staleTime: 30_000,
    });
  };

  const updateProfileMutation = useMutation({
    mutationKey: ["updateProfile"],
    mutationFn: async (dto: UpdateProfileDto) => {
      return await profileService.updateProfile(dto);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Profil berhasil diperbarui");
    },
    onError: () => {
      toast.error("Gagal memperbarui profil");
    },
  });

  const uploadAvatarMutation = useMutation({
    mutationKey: ["uploadAvatar"],
    mutationFn: async (dto: UploadAvatarDto) => {
      return await profileService.uploadAvatar(dto);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Foto profil berhasil diperbarui");
    },
    onError: () => {
      toast.error("Gagal mengunggah foto profil");
    },
  });

  return {
    useCurrentProfile,
    updateProfile: updateProfileMutation,
    uploadAvatar: uploadAvatarMutation,
  };
};
