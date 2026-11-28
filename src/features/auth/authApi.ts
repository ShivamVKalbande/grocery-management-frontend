import { apiClient } from '../../services/apiClient';
import type { AuthTokens } from '../../types/auth';

/** Signed in with a temporary password: choose a new one before anything else. */
export interface SetPasswordStep {
  mustChangePassword: true;
  setPasswordToken: string;
  name: string | null;
}
export const needsNewPassword = (r: AuthTokens | SetPasswordStep): r is SetPasswordStep => 'mustChangePassword' in r;
import type { CustomerRegisterFormValues, LoginFormValues } from '../../utils/validation';

export const authApi = {
  login: (input: LoginFormValues) => apiClient.post<AuthTokens | SetPasswordStep>('/auth/login', input).then((r) => r.data),

  setPassword: (setPasswordToken: string, newPassword: string) =>
    apiClient.post<AuthTokens>('/auth/set-password', { setPasswordToken, newPassword }).then((r) => r.data),

  registerCustomer: (input: CustomerRegisterFormValues) =>
    apiClient.post<AuthTokens>('/auth/register', { ...input, email: input.email || undefined }).then((r) => r.data),
};
