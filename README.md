# Esri Harness UX

Esri Harness MVP 的可点击交互原型，直接由 coding agent 在本目录维护。最初于 2026-11-13 从 [Figma Make 文件](https://www.figma.com/make/cKFoYusvskRtUwCcCmAcyi)导入；2026-12-01 根据已确认的产品方向改为以 Chat 为主的六阶段协作工作台。

> 2026-12-02：新增通用功能的管理入口已统一移至侧栏 **Settings**，包含 Providers、连接环境（局域网 / SSH）、定时任务、Browser / BrowserUse、本机与休眠、已归档 Chat。Chat 顶部不再显示 Browser 和定时任务入口；从 Settings 的 Browser 分类打开对应 Chat 的浏览器。Project / Stage 折叠与 Chat 归档操作保留在工作区，环境 / Provider 的日常选择仍在输入区。

> 2026-12-02 阶段调整：当前原型为六阶段，阶段 2「原型设计」合并原 2 与 4，保留阶段 3「视觉设计」。可交互原型可关联 Project repo、独立 repo 或其 folder；Figma 原型可关联设计链接。新项目骨架改为六阶段。旧阶段编号仅作为历史参考。

## 技术栈

应用入口使用 React、TypeScript、TSX 与 Vite。所有页面都由 React 组件渲染；应用状态、领域模型、共享控件和 Chat、Project、Settings、Devices 功能分别组织在 `src/` 下的 TypeScript / TSX 模块中。

## 本地运行

在仓库根目录执行：

```bash
pnpm install
pnpm dev
```

打开终端显示的本地地址。构建：`pnpm build`；类型检查：`pnpm typecheck`。

## 演示路径

1. 默认进入 **开发 → 实现安全重试策略**。中间是 Chat，右侧查看用户选定的输入版本、物料、阶段协作和个人运行环境。输入框内可切换 Codex、Claude、Copilot。
2. 打开 **项目概览**，查看长期维护的 GeoPlatform 产品。自动重试、搜索空状态、登录恢复等工作同时进行；六阶段独立，不设置全项目统一的当前阶段，也无需按序解锁。
3. 在任意阶段 **新建 Chat**，或创建不指定阶段的项目 Chat、完全独立的 Chat。默认本机私有。**快照** 会先展示已有历史，确认后生成待提交的文件草稿；不建立中心实时分享。
4. 通过 **选择输入** 手动指定物料版本。新增物料可表示文档、Figma、Git Repo、笔记引用；在 **编辑关联** 中查看 Chat、Stage、Project 的归属。独立 Chat 的物料只留在该 Chat。
5. 在项目 Chat 中 **发布成果 / 交接**，确认成果名称和摘要。可选生成面向任意阶段、指定同事的交接文件；不自动推进下一阶段。
6. 在 **待我处理** 查看交接，核对并勾选成果版本，选择自己的 Harness，确认后创建私有 Chat。交接草稿在项目同步中模拟提交后才进入本机待办视图，方便单人体验从仓库获取并接手的过程。
7. 在 **Settings → 本机与休眠** 查看“运行期间阻止自动闲置休眠”的演示开关。

## 模拟边界

页面用浏览器 `localStorage`（键 `esri-harness-chat-v2`）保存 Chat、物料、交接和防休眠开关。清除此键并刷新可恢复初始数据。为方便评审，每次刷新默认回到示例开发 Chat。

所有 Agent 回复、分享、发布、交接、人员和连接状态均为本地模拟。页面不会连接 Entra ID、Connector、Git、GHES 或 Harness，不会创建 worktree、运行 Agent、发送邀请或更改系统电源策略。已关联软件仅表示设计中的引用位置，并不表示具备真实读取或操作能力。当前未接入 Teams、SharePoint 或托管 Runner pool。

项目成员和阶段角色为示例。需求追踪是否独立成层、正式审阅规则、内置 Connector 清单尚未确定；原型不要求先创建 Task 才能开始 Chat。

产品依据见[Chat 协作讨论](https://github.com/pfcstyle/esri-agentic-engineering/blob/yawe9101/esri-harness/packages/esri-harness/design/08-chat-collaboration-discussion.md)与[七阶段团队交付](https://github.com/pfcstyle/esri-agentic-engineering/blob/yawe9101/esri-harness/packages/esri-harness/design/09-seven-stage-team-delivery.md)。

## 通用工作台能力（2026-12-01）

参考 [T3 Code](https://github.com/pingdotgg/t3code) 的通用工作台方向，新增以下原型操作：

- **折叠树**：项目行右侧箭头控制项目内容，每个阶段行控制该阶段的 Chat 列表，折叠状态保存在本机。
- **归档 / Settled**：Chat 标题旁的归档按钮将对话移到“已归档”；可查看和恢复。归档保留历史及物料，不暂停独立管理的定时任务。
- **Browser / BrowserUse**：从 Settings → Browser / BrowserUse 打开对应 Chat 的浏览器工具区，输入示例地址；显式授权当前 Chat 后可演示检查，结果回到 Chat。切换环境、地址、Provider 或归档后撤销控制权。窄屏切到浏览器面板，关闭后返回 Chat。
- **定时任务**：从 Settings → 定时任务查看和创建任务；支持单次、每日、工作日、每周、指定时间和输入物料，支持编辑、启停、删除及手动演示运行。每次演示新建一个私有 Chat。时区使用设备时区，不会建立真实计时器。
- **Environments**：Settings → 连接环境中管理本机、公司局域网服务与 SSH 开发机；可配置本机局域网入口、添加或编辑连接、模拟连接 / 断开。在 Chat 输入区选择执行环境。
- **Providers**：Settings → Providers 中配置 Codex、Claude、Copilot，指定所属环境、显示名称和模型标签，支持启用、停用与移除；Chat 只可选择当前环境中启用的 Provider。环境断开或 Provider 不可用时阻止演示执行。

上述新增配置也保存在 `esri-harness-chat-v2`。网络服务、SSH、浏览器自动化、定时执行和 Provider 登录都未真实接入。

状态回归检查无需安装新依赖：`node --test scripts/platform-state.test.mjs`（或运行本 package 的 `test` 脚本）。覆盖归档保留依据、环境切换的授权隔离、Provider 约束、下次时间计算、定时任务创建新 Chat 与 URL 协议限制。

## Project 来源与同步

通过侧栏 PROJECT 旁的加号创建项目，按“基本信息 → Git 仓库 → Figma”引导配置。来源均可跳过；项目中的“同步”入口可再次编辑。默认建议文件类成果使用开发仓库，在 `docs/agentic/` 下整理阶段资料；设计内容留在 Figma。

项目同步页支持查看 / 下载 `.esri-harness/project.json` 内容，以及粘贴导入同一个项目配置。本机路径、Chat、Providers 和登录状态不写入共享配置。不同 Project 的资料和阶段 Chat 分开显示。

阶段成果、交接记录与显式导出的 Chat 快照先成为文件草稿；在同步页预览，再演示提交推送。“检查上游更新”演示发现新版本，当前 Chat 的输入不变，需要手动改选。Git / Figma 同步和文件写入仍未实际接入，也未建立中心成员、消息或协作文件服务。

新增状态检查覆盖可选配置、配置可移植性、来源校验和上游更新不覆盖 Chat 输入：`node --test scripts/*.test.mjs`。详细方向见[项目来源与同步](https://github.com/pfcstyle/esri-agentic-engineering/blob/yawe9101/esri-harness/packages/esri-harness/design/11-source-native-project-sync.md)。

## 全新 Project 的骨架引导

创建 Project 第一步可选“关联已有项目 / repo”或“创建全新项目骨架”。后者指定本机目标目录和阶段资料目录，预览初始文件，再确认生成（演示）：项目 README、Git 忽略文件、可移植项目配置、六阶段资料模板和交接目录。可额外准备 src / tests / prototypes 空目录，不预设技术栈。

本地 Git 初始化是可选的模拟操作；远程仓库可稍后关联。文件计划进入项目同步页的草稿列表，不会写磁盘、覆盖现有文件、执行 git init 或创建远程 repo。目录计划中的同名文件标为跳过；真实实现需先检查目标目录。自定义阶段资料目录随共享配置导出，本机目标路径不导出。

## 阶段能力补充（2026-12-02）

点击左侧阶段名称进入阶段概览；旁边箭头仍可展开 / 收起 Chat。概览提供物料管理、来源配置、本机定时检查偏好、阶段 Skills 准备演示和成果通知草稿。物料可以编辑 Stage、Project 与本机 Chat 关联。

输入框“+”支持选择已有物料以及本机文件 / 图片。附件仅保存元数据，初始只属于当前 Chat，用户再显式增加其他关联。

通知草稿可在 Project 同步中预览；未实际发送消息。Skills、同步间隔与来源检查只保存演示状态，不安装文件、执行外部操作或创建后台任务。完整规则见[阶段能力设计](https://github.com/pfcstyle/esri-agentic-engineering/blob/yawe9101/esri-harness/packages/esri-harness/design/13-stage-capabilities-and-materials.md)。

## Chat 辅助侧栏（2026-12-02）

Chat 右上角不再提供新建按钮。右侧工具栏可切换上下文、Browser、Files、Terminal；同一工具再次点击即可收起。Files 与 Terminal 跟随当前 Chat 的执行环境，终端记录和未发送命令按 Chat / Environment 分开保存。Files 和 Shell 均为示例演示，没有真实文件访问或命令执行。

## 多平台 E2E Test 与 Devices（2026-12-02）

06 E2E Test 概览提供 Mobile / Browser / Desktop 说明及设备管理入口。Settings → Devices / 测试套件按执行环境管理目标和可选套件；Chat 右侧 Devices 侧栏用于选择目标、模拟安装 / 启动、授权当前 Agent、模拟执行和保存测试记录。

可以从 06 阶段打开“登录恢复路径回归”Chat，选择 iPhone Simulator → 测试套件 → 确认模拟安装 → 启动目标 → 允许 Agent 控制 → 演示 Agent 测试。测试记录明确标为演示，保存后成为 Chat / Stage 物料；原有输入不变。

当前使用示例 host / device，不安装真实 SDK、驱动或浏览器，不启动模拟器、不执行真实测试。macOS Native 显示适配待验证。设计与正式实现边界见[多平台 E2E Test 与 Devices](https://github.com/pfcstyle/esri-agentic-engineering/blob/yawe9101/esri-harness/packages/esri-harness/design/14-multiplatform-e2e-and-devices.md)。
