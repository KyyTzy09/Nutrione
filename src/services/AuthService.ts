import { LoginDto, RegisterDto } from "@/common/dto/authDto";
import axios from "axios";
import { apiClient } from "@/common/lib/apiClient";
import { deleteCookies, setCookies } from "@/lib/cookie";
import toast from "react-hot-toast";
import { setUserStore, userStore } from "@/common/lib/store";
import { UserModel } from "@/common/model/user";
import { setUserIdStore } from "@/common/lib/userId";
import { clearQueryCache } from "@/common/providers/QueryProvider";

function clearClientSessionState() {
  clearQueryCache();
  setUserStore(null);
  setUserIdStore("");

  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem("nutrione_account_settings_v1");
      localStorage.removeItem("nutrione_notif_read_v1");
      sessionStorage.removeItem("showLoginAlert");
      document.documentElement.classList.remove("dark", "reduce-motion");
    } catch {
      // ignore storage errors
    }
  }
}

class AuthService {
  async login(dto: LoginDto) {
    try {
      const res = await apiClient<{
        message: string;
        data: string;
      }>({
        url: `/auth/login`,
        data: dto,
        method: "post",
      });

      if (!res.data) {
        throw new Error("Invalid response from server");
      }

      clearClientSessionState();
      await setCookies(res.data);
      sessionStorage.setItem("showLoginAlert", "true");

      return res.data;
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || "Login gagal");
      }
      throw new Error("Terjadi kesalahan");
    }
  }

  async register(dto: RegisterDto) {
    const res = await apiClient<{
      message: string;
      data: UserModel;
    }>({
      url: `/auth/register`,
      data: dto,
      method: "post",
    });

    if (!res.data) {
      throw new Error("Invalid response from server");
    }

    setUserIdStore(res.data.user_id);
    toast.success("Berhasil Register");

    return res.data;
  }

  connectStrava(userId?: string) {
    const resolvedId = userId || userStore.state?.id;
    if (!resolvedId) {
      toast.error("Sesi user tidak ditemukan. Silakan login ulang terlebih dahulu.");
      return;
    }
    window.location.href = `${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/strava/redirect?user_id=${encodeURIComponent(resolvedId)}`;
  }

  async logout() {
    clearClientSessionState();
    await deleteCookies();
  }
}

export const authService = new AuthService();
