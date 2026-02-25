// src/stores/userStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// 定义用户信息的类型
export interface UserInfo {
  username: string;
  role: string;
}

interface UserState {
  token: string | null;
  userInfo: UserInfo | null;
  setToken: (token: string) => void;
  setUserInfo: (info: UserInfo) => void;
  logout: () => void;
}

// 使用 persist 中间件，这样数据会自动保存到 localStorage
export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      token: null,
      userInfo: null,
      // 设置 Token
      setToken: (token) => set({ token }),
      // 设置用户信息
      setUserInfo: (info) => set({ userInfo: info }),
      // 退出登录：清空所有状态
      logout: () => set({ token: null, userInfo: null }),
    }), {
      name: 'user-storage', // 存储在 localStorage 中的 key 名
    }
  )
);