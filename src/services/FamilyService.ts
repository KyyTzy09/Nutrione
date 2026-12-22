import { apiClient } from "@/common/lib/apiClient";
import {
  CreateFamilyRequestDto,
  UpdateFamilyAvatarDto,
  UpdateFamilyRequestDto,
} from "@/common/dto/familyDto";
import { getCookies } from "@/lib/cookie";
import { Family } from "@/common/model/family";

export type FamilyInviteRole = "PARENT" | "CHILD";

export interface FamilyInvite {
  id: string;
  family_id: string;
  family_name: string;
  family_desc: string;
  member_count: number;
  code: string;
  role: FamilyInviteRole;
  invite_url: string;
  used_count: number;
  is_active: boolean;
  is_expired: boolean;
  expires_at: string;
  created_at: string;
}

class FamilyService {
  async getFamilies() {
    const token = await getCookies();
    return apiClient<{ data: Family }>({
      method: "get",
      url: "/families/user",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async createNewFamily(dto: CreateFamilyRequestDto) {
    const token = await getCookies();

    if (!dto.familyAvatar) {
      throw new Error("Family avatar file is required");
    }

    const formData = new FormData();
    formData.append("name", dto.name);
    formData.append("description", dto.description);
    formData.append("image", dto.familyAvatar);

    return apiClient({
      method: "post",
      url: "/families",
      data: formData,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async updateFamily(id: string, dto: UpdateFamilyRequestDto) {
    const token = await getCookies();
    return apiClient({
      method: "patch",
      url: `/families/${id}`,
      data: dto,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async updateFamilyAvatar(dto: UpdateFamilyAvatarDto) {
    const token = await getCookies();

    if (!dto.familyAvatar) {
      throw new Error("Avatar file is required");
    }

    const formData = new FormData();
    formData.append("avatar", dto.familyAvatar);

    return apiClient({
      method: "patch",
      url: `/families/${dto.familyID}/avatar`,
      data: formData,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async deleteFamily(id: string) {
    const token = await getCookies();
    return await apiClient({
      method: "delete",
      url: `/families/${id}/delete`,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async createFamilyInvite(familyId: string, role: FamilyInviteRole) {
    const token = await getCookies();
    return apiClient<{ data: FamilyInvite }>({
      method: "post",
      url: `/families/${familyId}/invites`,
      data: { role },
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async getFamilyInvites(familyId: string) {
    const token = await getCookies();
    return apiClient<{ data: FamilyInvite[] }>({
      method: "get",
      url: `/families/${familyId}/invites`,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async revokeFamilyInvite(familyId: string, inviteId: string) {
    const token = await getCookies();
    return apiClient({
      method: "delete",
      url: `/families/${familyId}/invites/${inviteId}`,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async sendFamilyInviteWA(
    familyId: string,
    inviteId: string,
    phoneNumber: string
  ) {
    const token = await getCookies();
    return apiClient({
      method: "post",
      url: `/families/${familyId}/invites/${inviteId}/send-wa`,
      data: { phone_number: phoneNumber },
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async previewFamilyInvite(code: string) {
    const token = await getCookies();
    return apiClient<{ data: FamilyInvite }>({
      method: "get",
      url: `/families/invites/${encodeURIComponent(code.trim().toUpperCase())}`,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async joinFamilyByCode(code: string) {
    const token = await getCookies();
    return apiClient<{ data: Family }>({
      method: "post",
      url: "/families/join",
      data: { code: code.trim().toUpperCase() },
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }
}

export const familyService = new FamilyService();
