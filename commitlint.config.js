export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [
      2,
      'always',
      [
        'feat',     // 新功能
        'fix',      // 修复
        'docs',     // 文档
        'style',    // 格式（不影响代码运行的变动）
        'refactor', // 重构
        'perf',     // 性能优化
        'test',     // 测试
        'build',    // 构建系统或外部依赖变更
        'ci',       // CI 配置
        'chore',    // 其他杂项
        'revert',   // 回退
      ],
    ],
    'subject-max-length': [2, 'always', 100],
  },
};
