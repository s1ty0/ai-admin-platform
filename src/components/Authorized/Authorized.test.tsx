import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import Authorized from './index';
import { useUserStore } from '../../stores/userStore';

describe('Authorized component', () => {
  beforeEach(() => {
    useUserStore.setState({ permissions: [] });
  });

  it('should render children when user has permission', () => {
    useUserStore.setState({ permissions: ['user:delete'] });

    render(
      <Authorized permission="user:delete">
        <button>删除</button>
      </Authorized>
    );

    expect(screen.getByText('删除')).toBeInTheDocument();
  });

  it('should not render children when user lacks permission', () => {
    useUserStore.setState({ permissions: ['user:view'] });

    render(
      <Authorized permission="user:delete">
        <button>删除</button>
      </Authorized>
    );

    expect(screen.queryByText('删除')).not.toBeInTheDocument();
  });

  it('should render fallback when user lacks permission', () => {
    useUserStore.setState({ permissions: ['user:view'] });

    render(
      <Authorized permission="user:delete" fallback={<span>无权限</span>}>
        <button>删除</button>
      </Authorized>
    );

    expect(screen.queryByText('删除')).not.toBeInTheDocument();
    expect(screen.getByText('无权限')).toBeInTheDocument();
  });

  it('should support array of permissions (any match)', () => {
    useUserStore.setState({ permissions: ['user:edit'] });

    render(
      <Authorized permission={['user:edit', 'user:create']}>
        <button>操作</button>
      </Authorized>
    );

    expect(screen.getByText('操作')).toBeInTheDocument();
  });

  it('should hide when none of the array permissions match', () => {
    useUserStore.setState({ permissions: ['user:view'] });

    render(
      <Authorized permission={['user:edit', 'user:create']}>
        <button>操作</button>
      </Authorized>
    );

    expect(screen.queryByText('操作')).not.toBeInTheDocument();
  });
});
