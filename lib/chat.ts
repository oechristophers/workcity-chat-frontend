import api from "./api";

// Conversation & Message Types (subset based on backend aggregation)
export interface Conversation {
  _id: string;
  participants: string[];
  unreadCount: number;
  lastMessage?: Message;
  updatedAt: string;
  createdAt: string;
}

export interface Message {
  _id: string;
  conversation: string;
  sender: string;
  content: string;
  status: "sent" | "read";
  createdAt: string;
  updatedAt: string;
  readBy?: string[];
}

interface PaginatedResponse<T> {
  success: boolean;
  pagination: { page: number; limit: number; total: number; pages: number };
  data: T[];
}

export const chatApi = {
  listConversations: (page = 1, limit = 20) =>
    api.get<PaginatedResponse<Conversation>>(`/chat/conversations`, {
      params: { page, limit },
    }),
  getConversation: (id: string) =>
    api.get<{ success: boolean; data: Conversation }>(
      `/chat/conversations/${id}`
    ),
  totalUnread: () =>
    api.get<{ success: boolean; totalUnread: number }>(
      `/chat/conversations/unread/total`
    ),
  getMessages: (conversationId: string, page = 1, limit = 50) =>
    api.get<PaginatedResponse<Message>>(
      `/chat/conversations/${conversationId}/messages`,
      { params: { page, limit } }
    ),
  createConversation: (participants: string[]) =>
    api.post<{ success: boolean; data: Conversation }>(`/chat/conversations`, {
      participants,
    }),
  postMessage: (
    conversationId: string,
    content: string,
    attachments?: {
      type: "image" | "video" | "document";
      url: string;
      mimeType?: string;
      originalName?: string;
      size?: number;
    }[]
  ) =>
    api.post<{ success: boolean; data: Message }>(`/chat/messages`, {
      conversationId,
      content,
      attachments,
    }),
  markRead: (conversationId: string) =>
    api.post<{ success: boolean; message: string }>(`/chat/messages/read`, {
      conversationId,
    }),
};
