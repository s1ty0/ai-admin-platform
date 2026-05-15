import { describe, it, expect, beforeEach } from 'vitest';
import { useUserStore } from './userStore';

describe('userStore', () => {
  beforeEach(() => {
    // 重置 store 状态
    useUserStore.setState({
      token: null,
      userInfo: null,
      permissions: [],
    });
  });

  it('should set token', () => {
    useUserStore.getState().setToken('test-token');
    expect(useUserStore.getState().token).toBe('test-token');
  });

  it('should set user info and sync permissions', () => {
    useUserStore.getState().setUserInfo({
      id: 1,
      username: 'admin',
      role: 'admin',
      permissions: ['user:view', 'user:create', 'user:delete'],
    });

    const state = useUserStore.getState();
    expect(state.userInfo?.username).toBe('admin');
    expect(state.permissions).toEqual(['user:view', 'user:create', 'user:delete']);
  });

  it('should check hasPermission correctly', () => {
    useUserStore.setState({
      permissions: ['user:view', 'user:create'],
    });

    expect(useUserStore.getState().hasPermission('user:view')).toBe(true);
    expect(useUserStore.getState().hasPermission('user:delete')).toBe(false);
  });

  it('should check hasAnyPermission correctly', () => {
    useUserStore.setState({
      permissions: ['user:view'],
    });

    expect(useUserStore.getState().hasAnyPermission('user:view', 'user:delete')).toBe(true);
    expect(useUserStore.getState().hasAnyPermission('user:create', 'user:delete')).toBe(false);
  });

  it('should clear all state on logout', () => {
    useUserStore.setState({
      token: 'some-token',
      userInfo: { id: 1, username: 'test', role: 'admin' },
      permissions: ['user:view'],
    });

    useUserStore.getState().logout();

    const state = useUserStore.getState();
    expect(state.token).toBeNull();
    expect(state.userInfo).toBeNull();
    expect(state.permissions).toEqual([]);
  });
});
