import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { fetchUserList, createUser, updateUser, deleteUser } from '../../services/userService';
import type { UserQuery, UserItem } from '../../services/userService';
import { message } from 'antd';

/** 用户列表查询 */
export const useUsers = (params: UserQuery) => {
  return useQuery({
    queryKey: ['users', params],
    queryFn: () => fetchUserList(params),
    // 翻页时保留旧数据，避免闪烁
    placeholderData: keepPreviousData,
  });
};

/** 创建用户 */
export const useCreateUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<UserItem> & { password?: string }) => createUser(data),
    onSuccess: () => {
      message.success('创建成功');
      // 使所有用户列表缓存失效，触发重新请求
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (error: Error) => {
      message.error(error.message || '创建失败');
    },
  });
};

/** 更新用户 */
export const useUpdateUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<UserItem> }) => updateUser(id, data),
    onSuccess: () => {
      message.success('更新成功');
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (error: Error) => {
      message.error(error.message || '更新失败');
    },
  });
};

/** 删除用户（乐观更新） */
export const useDeleteUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteUser(id),
    // 乐观更新：立即从列表中移除，不等待接口返回
    onMutate: async (deletedId) => {
      // 取消正在进行的查询
      await queryClient.cancelQueries({ queryKey: ['users'] });

      // 保存之前的数据用于回滚
      const previousData = queryClient.getQueriesData({ queryKey: ['users'] });

      // 乐观更新所有用户列表缓存
      queryClient.setQueriesData(
        { queryKey: ['users'] },
        (old: { list: UserItem[]; total: number; page: number; pageSize: number } | undefined) => {
          if (!old) return old;
          return {
            ...old,
            list: old.list.filter(user => user.id !== deletedId),
            total: old.total - 1,
          };
        }
      );

      return { previousData };
    },
    onError: (_err, _id, context) => {
      // 回滚到之前的数据
      if (context?.previousData) {
        for (const [queryKey, data] of context.previousData) {
          queryClient.setQueryData(queryKey, data);
        }
      }
      message.error('删除失败');
    },
    onSuccess: () => {
      message.success('删除成功');
    },
    onSettled: () => {
      // 无论成功失败，最终都重新验证数据
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
};
