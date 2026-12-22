"use client";

import validateToken from "@/common/lib/validateToken";
import { getCookies } from "@/lib/cookie";
import { usePathname, useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { setUserStore, userStore } from "@/common/lib/store";
import { clearQueryCache } from "@/common/providers/QueryProvider";

interface AuthGuardProps {
  children: React.ReactNode;
}

function extractRoleFromJwt(token: string): string {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return "";
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64)) as { role?: string };
    return String(payload.role || "").toUpperCase();
  } catch {
    return "";
  }
}

function isDoctorAllowedPath(pathname: string): boolean {
  return pathname.startsWith("/dashboard/dokter");
}

export default function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [tokenStatus, setTokenStatus] = useState<"loading" | "false" | "true">(
    "loading"
  );
  const [userRole, setUserRole] = useState<string>("");

  useEffect(() => {
    const evaluate = async () => {
      const token = await getCookies();

      if (!token) {
        setTokenStatus("false");
        router.replace("/auth/login");
        return;
      }

      setTokenStatus("loading");
      const userData = await validateToken(token);
      if (!userData) {
        setTokenStatus("false");
        router.replace("/auth/login");
      } else {
        const raw = userData as unknown as Record<string, unknown>;
        const roleObj = (raw.Role ?? raw.role) as
          | Record<string, unknown>
          | string
          | undefined;
        const resolvedRole = (
          typeof roleObj === "string"
            ? roleObj
            : String(roleObj?.RoleName ?? roleObj?.role_name ?? "") ||
              extractRoleFromJwt(token)
        ).toUpperCase();

        const prevUserId = userStore.state?.id;
        if (prevUserId && prevUserId !== userData.user_id) {
          clearQueryCache();
        }

        setUserRole(resolvedRole);
        setUserStore({
          id: userData.user_id,
          email: userData.email,
          avatar: userData.avatar || "",
          name: userData?.full_name || "",
          role: resolvedRole,
        });
        setTokenStatus("true");
      }
    };

    evaluate();
  }, [router]);

  // Strict Role-Based Route Guard
  const isBlockedForRole =
    tokenStatus === "true" &&
    ((userRole === "DOCTOR" && !isDoctorAllowedPath(pathname)) ||
      (userRole !== "DOCTOR" && pathname.startsWith("/dashboard/dokter")));

  useEffect(() => {
    if (tokenStatus !== "true") return;

    if (userRole === "DOCTOR" && !isDoctorAllowedPath(pathname)) {
      router.replace("/dashboard/dokter");
      return;
    }

    if (userRole !== "DOCTOR" && pathname.startsWith("/dashboard/dokter")) {
      router.replace("/dashboard");
    }
  }, [tokenStatus, userRole, pathname, router]);

  if (tokenStatus === "loading" || isBlockedForRole) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-border border-t-[#FFE766] rounded-full animate-spin" />
          <p className="text-xs text-muted-foreground font-semibold">
            Memuat sesi...
          </p>
        </div>
      </div>
    );
  }

  if (tokenStatus === "false") {
    return null;
  }

  return <>{children}</>;
}
