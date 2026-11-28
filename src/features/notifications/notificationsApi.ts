import { apiClient } from '../../services/apiClient';
import type { PaginatedResponse } from '../../types/api';

export interface AppNotification {
  id: number;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export const notificationsApi = {
  list: (params: { page?: number; limit?: number; unreadOnly?: boolean } = {}) =>
    apiClient
      .get<PaginatedResponse<AppNotification>>('/notifications', { params: { ...params, unreadOnly: params.unreadOnly ? 'true' : undefined } })
      .then((r) => r.data),
  markRead: (id: number) => apiClient.patch(`/notifications/${id}/read`),
  markAllRead: () => apiClient.patch('/notifications/read-all'),
};
