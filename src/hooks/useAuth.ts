import { useMutation } from '@tanstack/react-query';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { authApi, needsNewPassword } from '../features/auth/authApi';
import { loggedOut, sessionEstablished } from '../features/auth/authSlice';
import { VENDOR_ROLES } from '../types/auth';

export function useAuth() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);

  const loginMutation = useMutation({
    mutationFn: authApi.login,
    // A temporary password signs nobody in: the login page asks for a new password first.
    onSuccess: (result) => {
      if (!needsNewPassword(result)) dispatch(sessionEstablished(result));
    },
  });

  const setPasswordMutation = useMutation({
    mutationFn: ({ token, newPassword }: { token: string; newPassword: string }) => authApi.setPassword(token, newPassword),
    onSuccess: (tokens) => dispatch(sessionEstablished(tokens)),
  });

  const registerMutation = useMutation({
    mutationFn: authApi.registerCustomer,
    onSuccess: (tokens) => dispatch(sessionEstablished(tokens)),
  });

  const logout = () => dispatch(loggedOut());

  return {
    user,
    isAuthenticated: !!user,
    isVendor: !!user && VENDOR_ROLES.includes(user.role),
    isCustomer: user?.role === 'CUSTOMER',
    isPlatformAdmin: user?.role === 'PLATFORM_ADMIN',
    login: loginMutation.mutateAsync,
    loginState: loginMutation,
    setPassword: setPasswordMutation.mutateAsync,
    register: registerMutation.mutateAsync,
    registerState: registerMutation,
    logout,
  };
}
