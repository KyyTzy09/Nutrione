import { LoginDto, RegisterDto } from "@/common/dto/authDto"
import { UserModel } from "@/common/model/user"
import { authService } from "@/services/AuthService"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import React from "react"
import toast from "react-hot-toast"


function extractRoleFromJwt(token?: string): string {
  if (!token) return "";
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

export const useLogin = (
  setError: React.Dispatch<React.SetStateAction<string | null>>
) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["login"],
    mutationFn: (dto: LoginDto) => authService.login(dto),
    onSuccess: (token) => {
      queryClient.clear();
      toast.success("Berhasil login!");
      const role = extractRoleFromJwt(token);
      if (role === "DOCTOR") {
        router.push("/dashboard/dokter");
      } else {
        router.push("/dashboard");
      }
    },

    onError: (err: Error) => {
      setError(err.message);
    },
  });
};


export const useRegister = (
  onSuccess?: (user: UserModel) => void
) => {
    const router = useRouter()
    return useMutation({
        mutationKey: ['register'],
        mutationFn: (dto: RegisterDto) => authService.register({ name : dto.name, phone_number : dto.phone_number, email : dto.email, gender : dto.gender, password: dto.password, date_of_birth : new Date(dto.date_of_birth).toISOString() }),
        onSuccess: () => {
          toast.success("Akun berhasil dibuat! Silakan masuk untuk memulai.");
          router.push("/auth/login");
        },
        onError: (err) => {
          toast.error(err.message)
        }
    })
}
