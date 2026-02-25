// src/hooks/useAuth.ts
import { useUserStore } from '../stores/userStore';

// 检查当前用户是否拥有某个权限码
// 真实项目中，权限码通常由后端返回，这里我们简化处理
export const usePermission = (permission: string) => {
  const userInfo = useUserStore((state) => state.userInfo);

  // 模拟权限逻辑：
  // admin 拥有所有权限
  // editor 只有查看权限，没有删除权限
  // viewer 只有查看权限
  if (userInfo?.role === 'admin') return true;
  
  if (permission === 'delete') {
    return false; // 非 admin 不能删除
  }

  return true;
};