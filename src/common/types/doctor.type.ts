export type ProfileResponse = {
  avatar_url?: string
}

export type RoleResponse = {
  id: string
  name: string
}

export type UserResponse = {
  user_id: string
  email: string
  full_name: string
  phone_number?: string | null

  role_id: string
  role?: RoleResponse | null
  profile?: ProfileResponse | null

  created_at: string
  updated_at: string
}

export type DoctorChatMessage = {
  id: string
  doctor_chat_id: string
  sender_id: string
  message: string
  created_at: string
}

export type DoctorChatRoom = {
  id: string
  doctor_id: string
  user_id: string

  doctor?: UserResponse | null
  user?: UserResponse | null
  messages: DoctorChatMessage[]

  created_at: string
}
