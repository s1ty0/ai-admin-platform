import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface UserInfo {
  id?: number;
  username: string;
  role: string;
  email?: string;
  permissions?: string[];
}

interface UserState {
  token: string | null;
  userInfo: UserInfo | null;
  permissions: string[];
  setToken: (token: string) => void;
  setUserInfo: (info: UserInfo) => void;
  setPermissions: (permissions: string[]) => void;
  logout: () => void;
  hasPermission: (code: string) => boolean;
  hasAnyPermission: (...codes: string[]) => boolean;
}

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      token: null,
      userInfo: null,
      permissions: [],
      setToken: (token) => set({ token }),
      setUserInfo: (info) => {
        set({ userInfo: info });
        // 同步设置 permissions
        if (info.permissions) {
          set({ permissions: info.permissions });
        }
      },
      setPermissions: (permissions) => set({ permissions }),
      logout: () => set({ token: null, userInfo: null, permissions: [] }),
      hasPermission: (code: string) => {
        const { permissions } = get();
        return permissions.includes(code);
      },
      hasAnyPermission: (...codes: string[]) => {
        const { permissions } = get();
        return codes.some(code => permissions.includes(code));
      },
    }),
    {
      name: 'user-storage',
    }
  )
);
