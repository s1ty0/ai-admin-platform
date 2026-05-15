import { useUserStore } from '../stores/userStore';

/**
 * 检查当前用户是否拥有指定权限码
 * 权限码由后端 RBAC 系统返回，存储在 userStore.permissions 中
 */
export const usePermission = (code: string): boolean => {
  return useUserStore((state) => state.permissions.includes(code));
};

/**
 * 检查当前用户是否拥有任一权限码
 */
export const useAnyPermission = (...codes: string[]): boolean => {
  const permissions = useUserStore((state) => state.permissions);
  return codes.some(code => permissions.includes(code));
};

/**
 * 获取当前用户的所有权限码
 */
export const usePermissions = (): string[] => {
  return useUserStore((state) => state.permissions);
};
