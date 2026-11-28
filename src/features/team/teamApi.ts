import { apiClient } from '../../services/apiClient';
import type { IssuedTempPassword } from '../../components/TempPasswordCard';

export type TeamRole = 'SHOP_OWNER' | 'SHOP_MANAGER' | 'SHOP_STAFF';

export interface TeamMember {
  userId: number;
  name: string | null;
  mobile: string;
  role: TeamRole;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  loginStatus?: 'WAITING' | 'ACTIVE'; // WAITING: hasn't signed in with the temporary password yet
}

export const teamApi = {
  list: () => apiClient.get<{ data: TeamMember[] }>('/team').then((r) => r.data.data),
  add: (input: { name: string; mobile: string; role: 'SHOP_MANAGER' | 'SHOP_STAFF' }) =>
    apiClient.post<TeamMember & IssuedTempPassword>('/team', input).then((r) => r.data),
  newTempPassword: (userId: number) => apiClient.post<IssuedTempPassword>(`/team/${userId}/temp-password`).then((r) => r.data),
  update: (userId: number, changes: { role?: 'SHOP_MANAGER' | 'SHOP_STAFF'; status?: 'ACTIVE' | 'INACTIVE' }) =>
    apiClient.patch<TeamMember>(`/team/${userId}`, changes).then((r) => r.data),
};
