"use client"

import React, { useMemo } from "react"
import { useRouter } from "next/navigation"
import { DoctorCard } from "@/components/konsultant/DoctorCard"
import { ChatSidebar } from "@/components/konsultant/ChatSidebar"
import { useSidebarLayout } from "@/components/ui/LayoutClient"
import {
  useGetAllDoctors,
  useGetAllUserDoctorChatRooms,
} from "@/hooks/useDoctorChat"

export default function KonsultanPage() {
  const router = useRouter()
  const { sidebarCollapsed } = useSidebarLayout()

  const containerWidth = useMemo(
    () => (sidebarCollapsed ? "max-w-screen-2xl" : "max-w-7xl"),
    [sidebarCollapsed]
  )

  const { data: doctorsData, isLoading: loadingDoctors } = useGetAllUserDoctorChatRooms()
  const { data: chatRoomsData, isLoading: loadingChatRooms } =
    useGetAllUserDoctorChatRooms()
  const handleChatDoctor = async (doctorId: string) => {
    router.push(`/dashboard/konsultasi/chat?chatId=${doctorId}`)
  }

  const handleChatFromSidebar = (chatId: string) => {
    router.push(`/dashboard/konsultasi/chat?chatId=${chatId}`)
  }

  if (loadingDoctors || loadingChatRooms) {
    return (
      <div className={`${containerWidth} mx-auto px-4 py-6`}>
        <div className="flex items-center justify-center min-h-100">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-500 mx-auto mb-4" />
            <p className="text-gray-600">Memuat data dokter...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`${containerWidth} mx-auto px-4 py-6`}>
      <div className="flex flex-col md:flex-row gap-4">
        {/* LIST DOKTER */}
        <div className="flex-1">
          <h1 className="text-2xl font-thin text-gray-300 mb-4">
            ---- Dokter Umum
          </h1>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {doctorsData?.map((doctor, i) => (
              <DoctorCard
                key={i}
                doctor={{ alumnus: "", id: doctor.ID, name: doctor.doctor?.full_name!, rating: 9, reviews: 10, price: "25000", practice: "", str: "" }}
                onChat={() => handleChatDoctor(doctor.ID)}
              />
            ))}
          </div>
        </div>

        {/* CHAT SIDEBAR */}
        <div className="hidden md:block w-80 shrink-0">
          <ChatSidebar
            activeDoctor=""
            messages={chatRoomsData ?? []}
            onChatClick={handleChatFromSidebar}
          />
        </div>
      </div>
    </div>
  )
}
