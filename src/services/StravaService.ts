import { apiClient } from "@/common/lib/apiClient";
import { getCookies } from "@/lib/cookie";

class StravaService {
  async getStravaProfile() {
    const token = await getCookies();
    const res = await apiClient<{
      message: string;
      data?: unknown;
    }>({
      url: "/strava/profile",
      method: "get",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res) {
      throw new Error("Invalid response from server");
    }
    return res;
  }

  async getStravaActivities() {
    const token = await getCookies();
    const res = await apiClient<{
      message: string;
      data?: unknown;
    }>({
      url: "/strava/activities",
      method: "get",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res) {
      throw new Error("Invalid response from server");
    }
    return res;
  }

  async getStravaActivityById(id: string) {
    const token = await getCookies();
    const res = await apiClient<{
      message: string;
      data?: unknown;
    }>({
      url: `/strava/activities/${id}`,
      method: "get",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res) {
      throw new Error("Invalid response from server");
    }
    return res;
  }
}

export const stravaService = new StravaService();
