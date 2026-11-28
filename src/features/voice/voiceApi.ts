import { apiClient } from '../../services/apiClient';

export type VoiceCommandResponse =
  | { requiresConfirmation: false; message: string }
  | { requiresConfirmation: true; preview: string; confirmationToken: string };

export const voiceApi = {
  // Nothing that changes data happens here: mutating commands only return a preview + token.
  command: (text: string) => apiClient.post<VoiceCommandResponse>('/voice/command', { text }).then((r) => r.data),
  // Only this call actually makes the change.
  confirm: (confirmationToken: string) => apiClient.post<{ action: string }>('/voice/confirm', { confirmationToken }).then((r) => r.data),
};
