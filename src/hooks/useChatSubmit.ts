import { useMutation } from "@tanstack/react-query";
import { aiMessageService } from "@/services/AiMessageService";
import { CreateMessageRequestDto } from "@/common/dto/ai/ai_messageDto";
import toast from "react-hot-toast";
import io from "socket.io-client";
type SocketType = ReturnType<typeof io>;

interface UseChatSubmitProps {
  chatId?: string;
  input: string;
  setInput: (value: string) => void;
  socket?: SocketType | null;
  onOptimisticUpdate?: (content: string) => void;
  onSuccess?: (data: any) => void;
  onError?: (error: any) => void;
}

export function useChatSubmit({
  chatId,
  input,
  setInput,
  socket,
  onOptimisticUpdate,
  onSuccess,
  onError,
}: UseChatSubmitProps) {
  const mutation = useMutation({
    mutationFn: (message: CreateMessageRequestDto) =>
      aiMessageService.createNewMessage(chatId!, message),

    onMutate: (variables) => {
      // Optimistic update - show message immediately
      if (onOptimisticUpdate) {
        onOptimisticUpdate(variables.content);
      }
      setInput("");
    },

    onSuccess: (data) => {
      // Emit message through socket for real-time update
      if (socket?.connected && chatId) {
        try {
          socket.emit("send:message", {
            chatId,
            message: data.data,
          });
        } catch (error) {
          console.error("Error emitting message:", error);
        }
      } else if (!socket?.connected) {
        console.warn("Socket not connected");
      }
      
      onSuccess?.(data);
    },

    onError: (error: any) => {
      console.error("Chat error:", error);
      toast.error("Gagal mengirim pesan");
      onError?.(error);
    },
  });

  const isValid = input.trim().length > 0;
  const isDisabled = !chatId || !isValid || mutation.isPending;

  const handleSubmit = () => {
    if (!chatId) {
      toast.error("Chat belum siap");
      return;
    }

    if (!isValid) return;

    if (!socket?.connected) {
      toast.error("Koneksi tidak stabil, coba lagi");
      return;
    }

    mutation.mutate({ content: input.trim() });
  };

  return {
    handleSubmit,
    isDisabled,
    isLoading: mutation.isPending,
  };
}
