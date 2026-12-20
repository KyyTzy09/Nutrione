import { useMutation } from "@tanstack/react-query";
import { aiMessageService } from "@/services/AiMessageService";
import { CreateMessageRequestDto } from "@/common/dto/ai/ai_messageDto";
import toast from "react-hot-toast";

interface UseChatSubmitProps {
  chatId?: string;
  input: string;
  setInput: (value: string) => void;
  onOptimisticUpdate?: (content: string) => void;
  onSuccess?: (data: any) => void;
  onError?: (error: any) => void;
}

export function useChatSubmit({
  chatId,
  input,
  setInput,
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

    mutation.mutate({ content: input.trim() });
  };

  return {
    handleSubmit,
    isDisabled,
    isLoading: mutation.isPending,
  };
}
