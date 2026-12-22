import { apiClient } from "@/common/lib/apiClient";
import { UpdateProfileDto, UploadAvatarDto } from "@/common/dto/profileDto";
import { getCookies } from "@/lib/cookie";

export type ThemePref = "light" | "dark" | "system";
export type AITonePref = "ringkas" | "ramah" | "detail";
export type AIFocusPref = "seimbang" | "turun_bb" | "massa_otot";

export interface UserSettingsDto {
  id?: string;
  user_id?: string;
  theme: ThemePref;
  reduce_motion: boolean;
  notif_daily_scan_wa: boolean;
  notif_daily_summary: boolean;
  notif_doctor_reply: boolean;
  ai_tone: AITonePref;
  ai_focus: AIFocusPref;
  ai_include_sources: boolean;
  ai_use_health_context: boolean;
}

class ProfileService {
  async getProfile() {
    const token = await getCookies();
    return await apiClient({
      method: "get",
      url: "/profiles",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async updateProfile(dto: UpdateProfileDto) {
    const token = await getCookies();
    return apiClient({
      method: "patch",
      url: "/profiles",
      data: dto,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async uploadAvatar(dto: UploadAvatarDto) {
    const token = await getCookies();
    const formData = new FormData();
    formData.append("avatar", dto.avatar);

    if (!dto.avatar) {
      throw new Error("Avatar file is required");
    }

    return apiClient({
      method: "post",
      url: "/profiles/avatar",
      data: formData,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async getSettings() {
    const token = await getCookies();
    return apiClient<{ data: UserSettingsDto }>({
      method: "get",
      url: "/profiles/settings",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async updateSettings(dto: Partial<UserSettingsDto>) {
    const token = await getCookies();
    return apiClient<{ data: UserSettingsDto }>({
      method: "patch",
      url: "/profiles/settings",
      data: dto,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }
}

export const profileService = new ProfileService();
