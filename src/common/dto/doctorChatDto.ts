import { UserModel } from "../model/user";

export interface DoctorDto {
  ID: string;
  CreatedAt: string;
  UpdatedAt: string;
  DeletedAt: string | null;
  name: string;
  specialization: string;
  rating: number;
  reviews: number;
  price: string;
  alumnus: string;
  practice: string;
  str: string;
  profile_picture?: string;
}

export interface DoctorChatRoomDto {
  ID: string;
  CreatedAt: string;
  user_id: string;
  user: UserModel
  doctor_id: string;
  doctor?: UserModel;
  messages: DoctorChatMessageDto[]
}

export interface DoctorChatMessageDto {
  ID: string;
  CreatedAt: string;
  UpdatedAt: string;
  DeletedAt: string | null;
  room_id: string;
  sender_id: string;
  sender_type: "user" | "doctor";
  message: string;
  is_read: boolean;
}

export interface CreateDoctorChatroomRequest {
  doctor_id: string;
}

export interface CreateDoctorChatMessageRequest {
  room_id: string;
  message: string;
}
