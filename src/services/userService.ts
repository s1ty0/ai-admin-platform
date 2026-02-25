import type { UserInfo } from '../stores/userStore';

interface LoginResponse {
  token: string;
  userInfo: UserInfo;
}

// 模拟网络延迟和登录验证
export const mockLogin = (username: string, password: string): Promise<LoginResponse> => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (username && password) {
        // 模拟成功返回
        resolve({
          token: 'mock-jwt-token-' + Math.random().toString(36).slice(2),
          userInfo: { username, role: 'admin' }
        });
      } else {
        // 模拟失败
        reject(new Error('用户名或密码不能为空'));
      }
    }, 800); // 模拟 800ms 的网络延迟
  })
};