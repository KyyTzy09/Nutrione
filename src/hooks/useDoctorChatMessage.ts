import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import DoctorChatMessageService from "@/services/DoctorChatMessageService";
import {
  CreateDoctorChatMessageRequest,
  DoctorChatMessageDto,
} from "@/common/dto/doctorChatDto";

/**
 * Hook to fetch all messages for a specific room
 */
export const useGetMessagesByRoomID = (roomID: string) => {
  return useQuery({
    queryKey: ["doctor-messages", roomID],
    queryFn: async () => {
      const response =
        await DoctorChatMessageService.GetMessagesByRoomID(roomID);
      return response.data;
    },
    enabled: !!roomID,
    staleTime: 60_000,
  });
};

/**
 * Hook to create a new message — appends directly to cache without refetching the whole chat
 */
export const useCreateDoctorMessage = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["create-doctor-chat-message"],
    mutationFn: async (data: CreateDoctorChatMessageRequest) => {
      const response = await DoctorChatMessageService.CreateNewMessage(data);
      return response.data;
    },
    onSuccess: (createdMessage, variables) => {
      if (!createdMessage) return;
      queryClient.setQueryData<DoctorChatMessageDto[]>(
        ["doctor-messages", variables.room_id],
        (prev = []) => {
          const createdId =
            (createdMessage as unknown as Record<string, unknown>).ID ??
            (createdMessage as unknown as Record<string, unknown>).id;
          const exists = prev.some((m) => {
            const raw = m as unknown as Record<string, unknown>;
            return (raw.ID ?? raw.id) === createdId;
          });
          if (exists) return prev;
          return [...prev, createdMessage];
        }
      );
    },
  });
};
