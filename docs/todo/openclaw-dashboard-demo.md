# OpenClaw Dashboard Demo - Todo 清单

来源计划：`/Users/lidechi/.openclaw/workspace/docs/plans/2026-02-02-openclaw-dashboard-1min-demo.md`

## Task 1: 添加基础工具和 npm scripts
- [ ] Step 1: 添加 devDependencies (remotion, @remotion/media-utils)
- [ ] Step 2: 添加 npm scripts (demo:record, demo:subs, demo:render, demo:all)
- [ ] Step 3: 运行 npm install
- [ ] Step 4: Git commit

## Task 2: 实现字幕时间库 + 测试 (TDD)
- [ ] Step 1: 编写失败的测试 (tests/subtitles.test.mjs)
- [ ] Step 2: 最小化实现 (scripts/openclaw-demo/lib/time.mjs, subtitles.mjs)
- [ ] Step 3: 重新运行测试
- [ ] Step 4: Git commit

## Task 3: 实现 Token 加载器
- [ ] Step 1: 实现 loadGatewayToken() (scripts/openclaw-demo/lib/token.mjs)
- [ ] Step 2: 快速手动检查
- [ ] Step 3: Git commit

## Task 4: Playwright 录制脚本 (60s, 30fps 时间线标记)
- [ ] Step 1: 实现 record.mjs 录制器
- [ ] Step 2: 运行录制
- [ ] Step 3: 验证 MP4 时长
- [ ] Step 4: Git commit

## Task 5: Remotion 合成 (烧录字幕)
- [ ] Step 1: 实现 Remotion composition (index.ts, Root.tsx, Demo.tsx)
- [ ] Step 2: Git commit

## Task 6: 编排器 (一键命令) + 端到端验证
- [ ] Step 1: 实现 run.mjs 编排器
- [ ] Step 2: 端到端运行
- [ ] Step 3: Git commit

---

## 交付物
- [ ] `recordings/openclaw-demo/final.mp4` (约 60s/30fps，带字幕)

## 关键约束
- Token 从 `~/.openclaw/openclaw.json` 读取，不要硬编码
- 使用 TDD（如适用）
- 所有记录写入 `recordings/openclaw-demo/`
