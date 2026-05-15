import React from 'react';
import { useUserStore } from '../../stores/userStore';

interface AuthorizedProps {
  /** 需要的权限码，满足任一即可渲染 */
  permission: string | string[];
  /** 无权限时的 fallback 内容，默认不渲染 */
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * 按钮/区块级权限控制组件
 * 
 * 用法:
 * <Authorized permission="user:delete">
 *   <Button danger>删除</Button>
 * </Authorized>
 * 
 * <Authorized permission={['user:edit', 'user:create']} fallback={<Button disabled>无权限</Button>}>
 *   <Button>编辑</Button>
 * </Authorized>
 */
const Authorized: React.FC<AuthorizedProps> = ({ permission, fallback = null, children }) => {
  const permissions = useUserStore((state) => state.permissions);

  const codes = Array.isArray(permission) ? permission : [permission];
  const hasPermission = codes.some(code => permissions.includes(code));

  if (!hasPermission) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
};

export default Authorized;
