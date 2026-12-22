import { apiClient } from "@/common/lib/apiClient";
import {
  CreateMessageRequestDto,
  CreateMessageWithMediaRequestDto,
} from "@/common/dto/ai/ai_messageDto";
import { getCookies } from "@/lib/cookie";
import { AIMessageModel } from "@/common/model/aimessage";

class AiMessageService {
  // 1. DELETE /aichats/message/{messageId} - DeleteMessageByID
  async deleteMessageById(messageId: string) {
    const token = await getCookies();
    return await apiClient({
      url: `/aichats/message/${messageId}`,
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });

  }

  // 1b. POST /aichats/message/{messageId}/retry - RetryMessageByID (in-place update)
  async retryMessageById(messageId: string) {
    const token = await getCookies();
    return await apiClient<{ data: AIMessageModel }>({
      url: `/aichats/message/${messageId}/retry`,
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // 2. POST /aichats/{aichatID}/message - CreateNewMessage
  async createNewMessage(
    aichatID: string,
    dto: CreateMessageRequestDto
  ) {
    if (!aichatID) {
      throw new Error("Chat ID is required");
    }

    const token = await getCookies();
    return apiClient<{ data: AIMessageModel }>({
      url: `/aichats/${aichatID}/message`,
      method: "POST",
      data: dto,
      headers: { Authorization: `Bearer ${token}` },
    });
  }


  // 3. POST /aichats/{aichatID}/message-img - CreateNewMessageWithImage
  async createNewMessageWithImage(
    aichatID: string,
    dto: CreateMessageWithMediaRequestDto
  ): Promise<any> {
    const formData = new FormData();
    formData.append("content", dto.content);
    formData.append("userId", dto.userId);
    formData.append("chatId", dto.chatId);
    formData.append("image", dto.image);

    const token = await getCookies();
    const res = await apiClient<{ data: AIMessageModel }>({
      url: `/aichats/${aichatID}/message-img`,
      method: "POST",
      data: formData,
      headers: {
        "Content-Type": "multipart/form-data",
        Authorization: `Bearer ${token}`,
      },
    });

    return res.data;
  }

  // 4. GET /aichats/{chatID}/message - GetAIChatMessageByChatID
  async getAIChatMessagesByChatID(chatID: string): Promise<AIMessageModel[]> {
    const token = await getCookies();
    const res = await apiClient<{ data: AIMessageModel[] }>({
      url: `/aichats/${chatID}/message`,
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    });

    return res.data;
  }

  // 5. DELETE /aichats/{chatID}/message - DeleteChatMessages
  async deleteChatMessages(chatId: string) {
    const token = await getCookies();
    return await apiClient({
      url: `/aichats/${chatId}/message`,
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
  }
}

export const aiMessageService = new AiMessageService();