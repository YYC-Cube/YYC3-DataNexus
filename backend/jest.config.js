// backend jest 配置（2026-12-05 U3 补建）：
// 此前无任何 jest 配置——devDeps 有 ts-jest 但未启用，默认 jest 不转译 .ts，
// 9 个 suite 全部套件级崩溃（Unit Tests job 自配置日起未绿过）。补 ts-jest 标准配置。
/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      tsconfig: {
        // 测试编译放宽（esModuleInterop 对齐应用侧；target 下探保证 node 兼容）
        esModuleInterop: true,
        allowJs: true,
        target: 'ES2022',
        module: 'commonjs',
      },
    }],
  },
  // 集成依赖（pg/socket.io-client 等）直连真实环境——CI Unit Tests job 起 postgres/redis
  // service 容器时可达；无容器环境跳过连接型用例由各 suite 自行 mock。
  testTimeout: 15000,
};
