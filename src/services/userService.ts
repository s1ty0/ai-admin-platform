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

// 模拟生成 100 条用户数据
const generateMockUsers = () => {
  const roles = ['admin', 'editor', 'viewer'];
  const statusList = ['active', 'inactive'];
  return Array.from({ length: 100 }, (_, i) => ({
    id: i + 1,
    username: `user_${i + 1}`,
    email: `user_${i + 1}@example.com`,
    role: roles[Math.floor(Math.random() * roles.length)],
    status: statusList[Math.floor(Math.random() * statusList.length)],
    createdAt: new Date(Date.now() - Math.random() * 1e10).toLocaleDateString(),
  }));
};

let mockUsers = generateMockUsers();

// 获取用户列表（带分页和筛选）
interface UserQuery {
  page: number;
  pageSize: number;
  username?: string;
  status?: string;
}

export const fetchUserList = (params: UserQuery) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      let filteredUsers = [...mockUsers];

      // 1. 筛选逻辑
      if (params.username) {
        filteredUsers = filteredUsers.filter(u => u.username.includes(params.username!));
      }
      if (params.status && params.status !== 'all') {
        filteredUsers = filteredUsers.filter(u => u.status === params.status);
      }

      // 2. 分页逻辑
      const total = filteredUsers.length;
      const start = (params.page - 1) * params.pageSize;
      const end = start + params.pageSize;
      const list = filteredUsers.slice(start, end);

      resolve({
        list,
        total,
        page: params.page,
        pageSize: params.pageSize,
      });
    }, 500);
  });
};

// 删除用户
export const deleteUser = (id: number) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      mockUsers = mockUsers.filter(u => u.id !== id);
      resolve({ success: true });
    }, 300);
  });
};