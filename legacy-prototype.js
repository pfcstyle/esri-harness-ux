import { createDeviceState } from "./device-state.js";
import { createDevicesUI } from "./devices.js";
import { createChatTools } from "./chat-tools.js";
import { createStageUI } from "./stage-ui.js";
import { attachmentMaterial, stageMaterials } from "./stage-capabilities.js";
import { STAGES, migrateStageState } from "./stage-model.js";
import { createProjectState, stageDirectory } from "./project-state.js";
import { createProjectUI } from "./project-sync.js";
import { createPlatformState } from "./platform-state.js";
import { createPlatformUI } from "./platform.js";
/* Interactive UX prototype. Demo data only; no external services or agent execution. */
const icons = {
  phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 18h4"/>',
  archive: '<path d="M3 4h18v5H3zM5 9v12h14V9M9 13h6"/>',
  browser:
    '<rect x="2" y="3" width="20" height="18" rx="2"/><path d="M2 8h20M6 5.5h.01M9 5.5h.01"/>',
  network:
    '<rect x="8" y="2" width="8" height="6" rx="1"/><path d="M12 8v7M4 15h16M4 15v3M20 15v3"/><rect x="1" y="18" width="6" height="4"/><rect x="17" y="18" width="6" height="4"/>',

  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  tasks:
    '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="m8 12 2.5 2.5L16 9"/>',
  bot: '<rect x="4" y="7" width="16" height="13" rx="3"/><path d="M12 3v4M8 13h.01M16 13h.01M9 17h6"/>',
  file: '<path d="M6 3h8l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M14 3v5h5M8 13h8M8 17h6"/>',
  activity: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
  settings:
    '<path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"/><path d="M19.4 15a8.6 8.6 0 0 0 .1-6l1.5-1.2-2-3.5-1.9.7a9 9 0 0 0-5.2-3L11.5 0h-4L7 2a9 9 0 0 0-5.2 3L0 4.3l-2 3.5L-.5 9a8.6 8.6 0 0 0 .1 6L-2 16.2l2 3.5 1.8-.7a9 9 0 0 0 5.2 3l.5 2h4l.5-2a9 9 0 0 0 5.2-3l1.8.7 2-3.5Z" transform="translate(2 0) scale(.8)"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  terminal:
    '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m6 9 3 3-3 3M12 15h5"/>',
  branch:
    '<circle cx="6" cy="4" r="2"/><circle cx="6" cy="20" r="2"/><circle cx="18" cy="7" r="2"/><path d="M6 6v12M18 9a6 6 0 0 1-6 6H6"/>',
  shield:
    '<path d="m12 2 8 4v6c0 5-3 8-8 10-5-2-8-5-8-10V6l8-4Z"/><path d="m9 12 2 2 4-4"/>',
  bolt: '<path d="m13 2-9 12h7l-1 8 10-12h-7l0-8Z"/>',
  message: '<path d="M4 4h16v13H8l-4 4V4Z"/>',
  folder: '<path d="M3 5h7l2 2h9v12H3V5Z"/>',
  users:
    '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2H3ZM17 5a3 3 0 0 1 0 6M16 14a5 5 0 0 1 5 5v1"/>',
  search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
  play: '<path d="m7 4 13 8-13 8V4Z"/>',
  pause: '<path d="M7 4v16M17 4v16"/>',
  stop: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
  share:
    '<path d="M18 8a3 3 0 1 0-2.8-4M18 8 7 12m0 0 11 4M7 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0ZM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  x: '<path d="M5 5 19 19M19 5 5 19"/>',
  external: '<path d="M9 5H5v14h14v-4M13 5h6v6M19 5l-9 9"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
  laptop:
    '<rect x="4" y="4" width="16" height="12" rx="2"/><path d="M2 20h20l-2-4H4l-2 4Z"/>',
  moon: '<path d="M20 14a8 8 0 0 1-10-10 8 8 0 1 0 10 10Z"/>',
};
function icon(name, size = 16) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.info}</svg>`;
}
function esc(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        ch
      ],
  );
}
const stages = STAGES;
const stageHints = [
  "明确问题、用户与行为边界",
  "验证主要交互与异常状态",
  "确认视觉、组件与响应式",
  "把已确认行为转成验收依据",
  "实现、审阅与集成交付",
  "验证真实路径，闭环产品缺陷",
];
const stageWork = [
  {
    person: "Yawei · 产品 / 技术",
    tools: "文档、笔记、Git Repo",
    result: "产品合同 · 决策与开放问题",
  },
  {
    person: "Li Chen · 交互",
    tools: "可交互原型 repo / folder、Figma Design",
    result: "可交互原型 · Figma 设计 · 状态验证记录",
  },
  {
    person: "Li Chen · 设计",
    tools: "Figma Design、组件库",
    result: "已批准设计 · 响应式与交付说明",
  },
  {
    person: "Ming Wei · 验收",
    tools: "合同、设计、原型引用",
    result: "验收合同 · 覆盖与冲突记录",
  },
  {
    person: "Yawei · 开发 / Reviewer",
    tools: "Devtopia / GHES · git / gh",
    result: "开发计划 · PR · 集成验证",
  },
  {
    person: "Ming Wei · QA",
    tools: "Browser / Mobile / Desktop、Devices、平台测试套件、CI",
    result: "各平台 E2E 证据 · 缺陷与复跑记录",
  },
];
const people = [
  {
    name: "Yawei Wang",
    initials: "YW",
    role: "项目负责人",
    job: "开发 · 产品分析",
    color: "blue",
  },
  {
    name: "Li Chen",
    initials: "LC",
    role: "成员",
    job: "交互 · 视觉设计",
    color: "purple",
  },
  {
    name: "Ming Wei",
    initials: "MW",
    role: "成员",
    job: "验收 · 测试",
    color: "green",
  },
];
const initialMaterials = [
  {
    id: "req",
    name: "自动重试 · 产品合同",
    type: "文档",
    version: "v3",
    owner: "Yawei",
    stage: 1,
    project: true,
    status: "已确认",
    desc: "发布请求最多重试 3 次；使用幂等键。请求已成功但响应丢失时，不重复创建服务。",
    source: "Git · docs/agentic/ · 固定版本引用（演示）",
  },
  {
    id: "accept",
    name: "自动重试 · 验收合同",
    type: "文档",
    version: "v2",
    owner: "Ming Wei",
    stage: 5,
    project: true,
    status: "已确认",
    desc: "覆盖超时、502、响应丢失与重试耗尽；每次重试记录次数与结果。",
    source: "Git · docs/agentic/ · 固定版本引用（演示）",
  },
  {
    id: "design",
    name: "发布状态 · 设计稿",
    type: "Figma",
    version: "已批准版本",
    owner: "Li Chen",
    stage: 3,
    project: true,
    status: "已确认",
    desc: "包含发布中、正在重试、已恢复和失败后的手动恢复状态。",
    source: "Figma Connector · 演示引用",
  },
  {
    id: "repo",
    name: "geo-platform/service-api",
    type: "Git Repo",
    version: "develop · a84c62f",
    owner: "Yawei",
    stage: 6,
    project: true,
    status: "代码依据",
    desc: "Devtopia / GHES 仓库；代码操作通过个人 Runner 的 git / gh 完成。",
    source: "Git Connector · 演示引用",
  },
  {
    id: "feedback",
    name: "搜索空状态 · 用户访谈",
    type: "笔记",
    version: "v1",
    owner: "Li Chen",
    stage: 1,
    project: true,
    status: "参考资料",
    desc: "用户希望区分没有匹配图层和网络加载失败，并提供清晰的恢复指引。",
    source: "Git · docs/agentic/stage-01/feedback.md（演示）",
  },
];
const initialChats = [
  {
    id: "retry",
    title: "实现安全重试策略",
    stage: 6,
    project: true,
    shared: false,
    harness: "Codex",
    inputs: ["req", "accept"],
    messages: [
      {
        who: "user",
        text: "根据已确认的需求和验收合同，先梳理安全重试的实现方案。",
      },
      {
        who: "agent",
        text: "已读取你选定的产品合同 v3 与验收合同 v2。\n\n建议先确认服务端幂等键，再添加有上限的退避重试，并为超时、502 和响应丢失分别补充测试。\n\n代码将使用你的本机 Runner，在独立 worktree 中处理。下面的计划可以先提交审阅。",
        card: "plan",
      },
    ],
  },
  {
    id: "visual",
    title: "搜索空状态的视觉方案",
    stage: 3,
    project: true,
    shared: false,
    harness: "Claude",
    inputs: ["feedback"],
    messages: [
      {
        who: "user",
        text: "搜索失败和无结果需要有明确区别，请先分析信息层级。",
      },
      {
        who: "agent",
        text: "建议用状态标题说明发生了什么，再提供一条可执行的恢复路径。无结果保留搜索词；请求失败提供重试。\n\n这里可以继续关联本次设计使用的 Figma 物料。其他需求的开发工作可以同时进行。",
      },
    ],
  },
  {
    id: "research",
    title: "下一版本的发布体验",
    stage: 1,
    project: true,
    shared: false,
    harness: "Copilot",
    inputs: ["feedback"],
    messages: [
      {
        who: "agent",
        text: "从用户反馈开始，先明确要解决的问题。你可以添加访谈、文档或 Repo 作为依据，将确认结论保存为仓库中的阶段成果，供同事后续引用。",
      },
    ],
  },
  {
    id: "qa",
    title: "登录恢复路径回归",
    stage: 7,
    project: true,
    shared: false,
    harness: "Claude",
    inputs: [],
    messages: [
      {
        who: "agent",
        text: "本次测试针对已集成的登录恢复路径。请选入要验证的验收合同和应用环境；无需等待其他需求的设计或开发完成。",
      },
    ],
  },
  {
    id: "personal",
    title: "关于 CLI 工具的一些想法",
    stage: 0,
    project: false,
    shared: false,
    harness: "Codex",
    inputs: [],
    messages: [
      {
        who: "agent",
        text: "这是一个独立 Chat。这里添加的物料仅属于本 Chat，不会自动出现在项目或阶段中。",
      },
    ],
  },
];
const KEY = "esri-harness-chat-v2";
let prototypeRoot;
let pendingViewState;
let publishMarkup = (markup) => {
  if (prototypeRoot) prototypeRoot.innerHTML = markup;
};
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem(KEY) || "{}");
} catch {}
const state = {
  ...createPlatformState(saved),
  ...createDeviceState(saved),
  ...createProjectState(saved),
  stageSchemaVersion: saved.stageSchemaVersion,
  view: "chat",
  chat: "retry",
  stage: 6,
  stageTab: 0,
  stagePreferences: saved.stagePreferences || {},
  notifications: saved.notifications || [],
  auxiliarySessions: saved.auxiliarySessions || {},
  panel: window.matchMedia("(min-width: 1100px)").matches,
  mobile: false,
  query: "",
  chats: saved.chats || initialChats,
  materials: saved.materials || initialMaterials,
  inbox: saved.inbox || [
    {
      id: "handoff-initial",
      title: "验收合同已确认，请开始开发",
      from: "Ming Wei",
      stage: 6,
      inputs: ["accept"],
      accepted: false,
    },
  ],
  awake: saved.awake ?? true,
};
migrateStageState(state);
for (const chat of state.chats) {
  if (chat.project) chat.projectId ||= "geoplatform";
  chat.environment ||= "local";
  if (!Object.hasOwn(chat, "providerId"))
    chat.providerId =
      state.providers.find(
        (p) =>
          p.environment === chat.environment &&
          p.harness === chat.harness &&
          p.enabled,
      )?.id || "";
  chat.browserGranted = false;
  chat.deviceGrant = null;
  if (saved.sourceSyncVersion !== 1) chat.shared = false;
  for (const msg of chat.messages) {
    if (msg.who === "agent" && !msg.harness) msg.harness = chat.harness;
  }
}
for (const device of state.devices) delete device.leasedBy;
for (const m of state.materials) {
  if (m.project || m.stage) m.projectId ||= "geoplatform";
}
for (const item of state.inbox) {
  item.projectId ||= "geoplatform";
  item.syncState ||=
    item.id === "handoff-initial" ? "fetched-demo" : "local-draft";
}
for (const task of state.schedules) {
  if (task.project) task.projectId ||= "geoplatform";
}
if (state.activeProject !== "geoplatform") state.view = "overview";
const project = () => state.projects.find((p) => p.id === state.activeProject);
const inProject = (item) => item.projectId === state.activeProject;
const projectName = (id) =>
  state.projects.find((p) => p.id === (id || state.activeProject))?.name ||
  "项目";
let modalReturn = null;
const current = () => state.chats.find((c) => c.id === state.chat);
const material = (id) => state.materials.find((m) => m.id === id);
const persist = () => {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        chats: state.chats,
        materials: state.materials,
        inbox: state.inbox,
        awake: state.awake,
        projectExpanded: state.projectExpanded,
        stageExpanded: state.stageExpanded,
        environments: state.environments,
        providers: state.providers,
        schedules: state.schedules,
        lan: state.lan,
        sourceSyncVersion: 1,
        stageSchemaVersion: state.stageSchemaVersion,
        projects: state.projects,
        activeProject: state.activeProject,
        projectSync: state.projectSync,
        stagePreferences: state.stagePreferences,
        notifications: state.notifications,
        auxiliarySessions: state.auxiliarySessions,
        devices: state.devices,
        testSuites: state.testSuites,
        testHostPlatforms: state.testHostPlatforms,
      }),
    );
  } catch {}
};
const avatar = (text = "YW", color = "blue") =>
  `<span class="avatar ${color}">${esc(text)}</span>`;
const button = (text, action, style = "", attrs = "") =>
  `<button type="button" class="btn ${style}" data-action="${action}" ${attrs}>${text}</button>`;
const stageLabel = (n) => (n ? `Phase ${n} · ${stages[n - 1]}` : "未指定阶段");
const badge = (text, kind = "") =>
  `<span class="badge ${kind}">${esc(text)}</span>`;
function sidebar() {
  const active = state.chats.filter((c) => !c.archived);
  return `<aside class="sidebar ${state.mobile ? "open" : ""}" aria-label="主导航"><div class="brand"><span class="brand-mark">✦</span>Esri Harness <small>PREVIEW</small></div>${button(icon("plus") + " 新建 Chat", "new", "new-chat")}<button class="nav-line ${state.view === "inbox" ? "active" : ""}" data-action="inbox">${icon("bell")}待我处理 <span class="count">${state.inbox.filter((x) => inProject(x) && !x.accepted && x.syncState !== "local-draft").length}</span></button><div class="sidebar-scroll"><div class="nav-label">PROJECT <span class="row">${button(icon("plus"), "project-new", "icon-button", 'aria-label="创建 Project"')}${button(icon("search"), "search", "icon-button", 'aria-label="搜索 Chat"')}</span></div><label class="project-switcher"><span class="sr-only">选择 Project</span><select id="project-switcher">${state.projects.map((p) => `<option value="${p.id}" ${p.id === state.activeProject ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></label><div class="project-tree-heading"><button class="project-name" data-action="overview"><span class="project-symbol">${esc(project().name.slice(0, 1).toUpperCase())}</span><span><strong>${esc(project().name)}</strong><small>Git + Figma · 本机工作台</small></span></button>${button(icon("chevron"), "toggle-project", "icon-button disclosure " + (state.projectExpanded ? "expanded" : ""), `aria-label="${state.projectExpanded ? "收起" : "展开"} ${esc(project().name)}" aria-expanded="${state.projectExpanded}" aria-controls="project-tree"`)}</div><div id="project-tree" ${state.projectExpanded ? "" : "hidden"}><div class="project-tools">${button("物料", "materials", state.view === "materials" ? "selected" : "")}${button("协作", "members", state.view === "members" ? "selected" : "")}${button("概览", "overview", state.view === "overview" ? "selected" : "")}${button("同步", "project-sync", state.view === "project-sync" ? "selected" : "")}</div><div class="nav-label stage-tree-label">工作阶段 <span>按需协作</span></div><nav class="stage-nav" aria-label="项目阶段">${stages
    .map((name, i) => {
      const n = i + 1,
        chats = active.filter(
          (c) => c.project && inProject(c) && c.stage === n,
        ),
        expanded = !!state.stageExpanded[n];
      return `<div class="stage-group"><div class="stage-tree-row">${button(icon("chevron", 12), "toggle-stage", "icon-button stage-disclosure " + (expanded ? "expanded" : ""), `data-stage="${n}" aria-label="${expanded ? "收起" : "展开"} ${name} 的 Chat" aria-expanded="${expanded}" aria-controls="stage-chats-${n}"`)}<button class="stage-item ${state.stage === n && (state.view === "stage" || (state.view === "chat" && current()?.project)) ? "active" : ""}" data-action="stage" data-stage="${n}"><span class="stage-number">${String(n).padStart(2, "0")}</span><span class="stage-name">${name}</span><span class="count">${chats.length || "·"}</span></button></div><div class="stage-chats" id="stage-chats-${n}" ${expanded ? "" : "hidden"}>${chats.map(chatNav).join("")}${button(icon("plus", 12) + " 新建 Chat", "new", "tree-new", `data-stage="${n}"`)}</div></div>`;
    })
    .join("")}</nav>${
    active.some((c) => c.project && inProject(c) && !c.stage)
      ? '<div class="nav-label">项目 CHAT</div>' +
        active
          .filter((c) => c.project && inProject(c) && !c.stage)
          .map(chatNav)
          .join("")
      : ""
  }</div><div class="nav-label">独立 CHAT</div>${active
    .filter((c) => !c.project)
    .map(chatNav)
    .join(
      "",
    )}</div><div class="sidebar-utilities">${button(icon("settings") + " Settings", "settings", "utility-link " + (platform.settingsViews.includes(state.view) ? "selected" : ""))}</div><div class="sidebar-bottom"><div class="account">${avatar()}<span><strong>Yawei Wang</strong><small>Microsoft Entra ID</small></span></div></div></aside>`;
}
function chatNav(c) {
  return `<button class="chat-nav ${state.chat === c.id && state.view === "chat" ? "selected" : ""}" data-action="chat" data-id="${c.id}">${icon(c.shared ? "users" : "message", 14)}<span>${esc(c.title)}</span></button>`;
}
function header() {
  const c = current();
  return `<header class="topbar">${button(icon("menu"), "menu", "icon-button mobile-only", 'aria-label="切换导航"')}<div class="breadcrumb"><button data-action="overview">${c?.project || state.view !== "chat" ? esc(project().name) : "独立 Chat"}</button><span>/</span><span>${state.view === "chat" ? (c?.project ? stageLabel(c.stage) : "我的对话") : { devices: "Settings / Devices 与测试套件", stage: stageLabel(state.stage), overview: "项目概览", members: "项目成员", materials: "项目物料", inbox: "待我处理", archived: "Settings / 已归档", environments: "Settings / 连接环境", providers: "Providers", settings: "Settings / Providers", "browser-settings": "Settings / Browser", "runner-settings": "Settings / 本机", schedules: "Settings / 定时任务", "project-sync": "配置与同步" }[state.view]}</span></div><div class="top-actions"><span class="demo-dot"></span><span class="demo-label">交互原型 · 演示数据</span>${avatar()}</div></header>`;
}
function message(m, c) {
  const agent = m.who === "agent";
  return `<article class="message ${agent ? "agent-message" : "user-message"}">${agent ? '<span class="agent-symbol">✦</span>' : avatar()}<div class="message-body"><div class="message-author">${agent ? esc(m.harness || c.harness) : "Yawei Wang"}<span>${agent ? "由 Yawei 发起" : "你"} · 刚刚</span></div><div class="message-text">${esc(m.text).replace(/\n/g, "<br>")}</div>${m.card === "plan" ? `<div class="result-card"><div class="row"><span class="file-symbol">${icon("file")}</span><div><strong>安全重试 · 实现计划</strong><small>草案 · 当前 Chat</small></div>${badge(c.planApproved ? "已确认" : "待确认", c.planApproved ? "green" : "amber")}</div><ol><li>确认幂等约束与错误分类</li><li>实现有上限的退避重试</li><li>补充故障注入与回归验证</li></ol><div class="card-actions">${button("查看计划", "plan")}${button(c.planApproved ? "已确认计划" : "确认计划", "approve", "primary", c.planApproved ? "disabled" : "")}</div></div>` : ""}${m.card === "published" ? `<div class="inline-notice">${icon("check")}阶段成果草稿已生成；提交到仓库后，同事可选择作为输入。</div>` : ""}</div></article>`;
}
function chatView() {
  const c = current();
  const peers = state.chats.filter(
    (x) =>
      !x.archived &&
      x.project === c.project &&
      (!c.project || x.projectId === c.projectId) &&
      (c.project ? x.stage === c.stage : true),
  );
  return `<div class="chat-workspace ${state.panel ? "with-panel" : ""} ${state.tool === "browser" ? "with-browser" : ""}"><section class="conversation"><div class="stage-heading"><div><div class="eyebrow">${c.project ? `${c.stage ? "PHASE " + String(c.stage).padStart(2, "0") : "PROJECT CHAT"} / ${esc(project().name).toUpperCase()}` : "PERSONAL CHAT"}</div><h1>${c.project ? (c.stage ? stages[c.stage - 1] : "项目对话") : "我的独立 Chat"}</h1><p>${c.project ? stageHints[c.stage - 1] || "从一段对话开始，按需组织工作" : "自由探索，随时开始。"}</p></div></div><div class="chat-tabs" aria-label="本阶段对话">${peers.map((x) => `<button data-action="chat" data-id="${x.id}" class="${x.id === c.id ? "active" : ""}">${icon(x.shared ? "users" : "lock", 13)}${esc(x.title)}</button>`).join("")}</div><div class="chat-title"><div><h2>${esc(c.title)}</h2><span>${icon(c.shared ? "users" : "lock", 12)} ${c.shared ? "已导出快照 · 新消息仅本机" : "本机私有 Chat"}</span></div><div class="row">${button(icon("archive"), c.archived ? "restore-chat" : "settle-chat", "icon-button", `data-id="${c.id}" aria-label="${c.archived ? "恢复 Chat" : "归档 Chat"}"`)}${button(icon("share") + " 快照", "share")}</div></div><div class="messages" id="messages">${c.messages.length ? c.messages.map((m) => message(m, c)).join("") : `<div class="empty-chat"><span>✦</span><h2>从这里开始${c.stage ? stages[c.stage - 1] : "新的思考"}</h2><p>先选择需要的物料，再让你的 Agent 帮你推进工作。</p>${button("选择输入物料", "inputs")}</div>`}</div><div class="compose-wrap">${c.archived ? `<div class="archived-banner">${icon("archive")}<div><strong>此 Chat 已归档</strong><p>历史与物料已保留。恢复后可继续对话。</p></div>${button("恢复 Chat", "restore-chat", "primary", `data-id="${c.id}"`)}</div>` : `<div class="context-summary">${icon("file", 13)}<button data-action="inputs">${c.inputs.length} 项已选输入</button><span>·</span><span>${c.project ? stageLabel(c.stage) : "物料仅属于此 Chat"}</span>${c.planApproved ? badge("计划已确认", "green") : ""}</div><form id="composer" class="composer"><label class="sr-only" for="prompt">发送给 Agent 的消息</label><textarea id="prompt" data-chat="${c.id}" name="prompt" rows="2" placeholder="${c.stage === 5 ? "描述下一步实现，或请 Agent 审阅计划…" : "和你的 Agent 一起推进这项工作…"}" required>${esc(c.draft || "")}</textarea>${c.inputs.filter((id) => material(id)?.attachment).length ? `<div class="attachment-chips">${c.inputs.filter((id) => material(id)?.attachment).map((id) => `<span>${icon("file", 12)}${esc(material(id).name)}${button(icon("x", 12), "remove-attachment", "icon-button", `data-id="${id}" aria-label="从输入移除 ${esc(material(id).name)}"`)}</span>`).join("")}</div>` : ""}<div class="composer-controls"><div class="row">${platform.executionControls(c)}${button(icon("plus"), "attachments", "icon-button", 'aria-label="添加文件、图片或物料"')}</div><button class="send" aria-label="发送消息">${icon("arrow")}</button></div></form><div class="compose-note">${platform.executionIssue(c) || "使用你自己的 Harness 配置 · 所有回复与操作均为原型模拟"}</div>`}</div></section>${state.panel ? (state.tool === "browser" ? platform.browserPanel(c) : state.tool === "context" ? contextPanel(c) : state.tool === "devices" ? devices.panel(c) : chatTools.panel(c)) : ""}${chatTools.rail()}</div>`;
}
function materialRow(m) {
  return `<button class="material-row" data-action="material" data-id="${m.id}"><span class="file-symbol ${m.type === "Figma" ? "purple" : ""}">${icon(m.type === "Git Repo" ? "branch" : m.type === "Figma" ? "grid" : "file")}</span><span><strong>${esc(m.name)}</strong><small>${esc(m.version)} · ${esc(m.status)}</small></span>${icon("chevron", 13)}</button>`;
}
function contextPanel(c) {
  const related = state.materials.filter((m) => m.chats?.includes(c.id));
  const env = platform.environment(c.environment);
  const work = c.stage ? stageWork[c.stage - 1] : null;
  return `<aside id="chat-context" tabindex="-1" class="context-panel" aria-label="当前 Chat 上下文"><div class="panel-title"><strong>工作上下文</strong>${button(icon("x"), "panel", "icon-button", 'aria-label="收起上下文"')}</div><div class="panel-section"><div class="section-label">本次输入 ${button("选择", "inputs", "text-button")}</div><p class="helper">由你选择，不自动带入其他阶段讨论。</p>${c.inputs.length ? c.inputs.map((id) => materialRow(material(id))).join("") : '<p class="empty-small">尚未选择输入物料。</p>'}</div><div class="panel-section"><div class="section-label">Chat 物料 ${button(icon("plus"), "add-material", "icon-button", 'aria-label="添加 Chat 物料"')}</div>${related.length ? related.map(materialRow).join("") : '<p class="empty-small">添加参考资料，或保存本次工作的成果。</p>'}</div>${work ? `<div class="panel-section"><div class="section-label">阶段协作</div><p class="collaboration-person">${icon("users", 14)} ${work.person}</p><p class="helper">相关软件 / 资料：${work.tools}</p><p class="helper">可发布成果：${work.result}</p><small class="helper">人员为示例 · 软件尚未连接</small></div>` : ""}${c.stage === 2 ? projects.prototypeSummary() : ""}<div class="panel-section"><div class="section-label">我的执行环境</div><div class="environment">${icon("laptop")}<div><strong>${esc(env?.name)}</strong><small>${env?.connected ? "演示已连接" : "未连接"} · ${esc(state.providers.find((p) => p.id === c.providerId)?.name || "未选 Provider")}</small></div><span class="online"></span></div>${c.stage === 5 ? `<button class="repo-link" data-action="material" data-id="repo">${icon("branch")} yawei/retry-map-publish</button><p class="helper">${c.environment === "local" ? "独立 worktree · Harness 切换沿用本机环境" : "仓库关联示例 · 远程 worktree 尚未配置"}</p>` : '<p class="helper">本阶段可选关联仓库。</p>'}</div><div class="panel-section"><div class="section-label">阶段成果</div><p class="helper">确认后发布，供团队按需引用。</p>${button(icon("share") + " 发布成果 / 交接", "publish", "full")}</div><div class="panel-tip">${icon("info")}<p>阶段独立推进。这里的工作不会等待项目的其他阶段全部完成。</p></div></aside>`;
}
function overview() {
  return `<section class="page"><div class="page-heading"><div class="eyebrow">PRODUCT PROJECT</div><h1>${esc(project().name)}</h1><p>一个持续演进的产品，多项工作同时推进。</p></div>${projects.summary()}<div class="project-banner"><div><strong>团队通过成果协作</strong><p>在自己的 Chat 工作，按需引用资料、审阅和交接。</p></div>${button(icon("plus") + " 新建 Chat", "new", "primary")}</div><div class="section-heading"><h2>六个工作阶段</h2><span>各自推进 · 按需关联</span></div><div class="stage-grid">${stages
    .map((s, i) => {
      const cs = state.chats.filter(
        (c) => c.project && inProject(c) && !c.archived && c.stage === i + 1,
      );
      return `<button class="stage-card" data-action="stage" data-stage="${i + 1}"><span class="phase-index">PHASE ${String(i + 1).padStart(2, "0")}</span><h3>${s}</h3><p>${stageHints[i]}</p><div class="stage-card-footer"><span>${cs.length ? cs.length + " 条 Chat" : "可随时开始"}</span>${icon("arrow", 15)}</div></button>`;
    })
    .join(
      "",
    )}</div><div class="section-heading"><h2>最近的工作</h2><span>不同需求可以处在不同阶段</span></div><div class="work-list">${state.chats
    .filter((c) => c.project && inProject(c) && !c.archived)
    .slice(0, 5)
    .map(
      (c) =>
        `<button data-action="chat" data-id="${c.id}">${icon("message")}<strong>${esc(c.title)}</strong><span>${stageLabel(c.stage)}</span>${badge(c.shared ? "已导出快照" : "本机私有")}${icon("arrow")}</button>`,
    )
    .join("")}</div></section>`;
}
function materialsView() {
  return `<section class="page"><div class="page-heading row-between"><div><div class="eyebrow">PROJECT MATERIALS</div><h1>项目物料</h1><p>引用同一份物料，在不同阶段和 Chat 中复用。</p></div>${button(icon("plus") + " 添加物料", "add-material", "primary")}</div><div class="filter-bar"><label class="search-field">${icon("search")}<input id="material-search" placeholder="搜索物料" aria-label="搜索物料" value="${esc(state.query)}"></label><span class="helper">Connector 可逐步扩展 · 当前为演示引用</span></div><div class="material-grid" id="material-results">${materialCards()}</div></section>`;
}
function materialCards(collection = state.materials.filter((m) => m.project && inProject(m))) {
  return (
    collection
      .filter((m) => m.name.includes(state.query))
      .map(
        (m) =>
          `<button class="material-card" data-action="material" data-id="${m.id}"><div class="row-between"><span class="file-symbol">${icon(m.type === "Git Repo" ? "branch" : m.type === "Figma" ? "grid" : "file")}</span>${badge(m.type)}</div><h3>${esc(m.name)}</h3><p>${esc(m.version)} · ${esc(m.owner)}</p><div class="tags">${m.project ? badge("Project") : ""}${m.stage ? badge("Phase " + m.stage) : ""}${m.chats?.length ? badge(m.chats.length + " Chat") : ""}</div></button>`,
      )
      .join("") ||
    '<div class="empty-small">未找到匹配物料。请尝试其他关键词。</div>'
  );
}
function membersView() {
  return `<section class="page"><div class="page-heading"><div class="eyebrow">PROJECT COLLABORATORS</div><h1>通过来源软件协作</h1><p>同事导入同一个项目配置，各自在自己的设备和工具中工作。</p></div><div class="info-block">${icon("info")}<p>仓库访问与审阅权限由 Git 平台管理；设计访问与编辑权限由 Figma 管理。Harness 不维护一个中心成员权限库，也不将 Entra ID 登录视为源系统授权。</p></div>${project().id === "geoplatform" ? `<div class="members-grid">${people.map((p) => `<article class="member-card">${avatar(p.initials, p.color)}<h2>${p.name}</h2>${badge("协作角色示例")}<p>${p.job}</p><small>来源软件权限各自配置</small></article>`).join("")}</div>` : ""}<div class="settings-card"><h2>让同事使用同一个 Project</h2><p>共享仓库中的 .esri-harness/project.json；同事导入配置，选择自己的目录，再登录自己的 Git、Figma 与 Harness。</p><div class="row sync-actions">${button("查看共享配置", "project-export")}${button("从配置加入 Project", "project-import")}</div></div></section>`;
}
function inboxView() {
  return `<section class="page"><div class="page-heading"><div class="eyebrow">YOUR INBOX</div><h1>待我处理</h1><p>从仓库交接记录整理待办，确认输入后在自己的本机 Chat 中继续。</p><p class="helper">这是已获取记录的本地视图，不是中心消息服务。未提交的交接草稿在“项目同步”中查看。</p></div>${state.inbox
    .filter((item) => inProject(item) && item.syncState !== "local-draft")
    .map(
      (item) =>
        `<article class="inbox-card"><div class="row-between">${badge(item.accepted ? "已接收" : "成果交接", item.accepted ? "green" : "amber")}<small>${esc(item.from)} · Git 交接记录</small></div><h2>${esc(item.title)}</h2><p>建议用于 ${stageLabel(item.stage)}。仅带入下方明确选定的成果。</p>${item.inputs.map((id) => materialRow(material(id))).join("")}<div class="card-actions">${button("查看成果", "material", "", `data-id="${item.inputs[0]}"`)}${button(item.accepted ? "打开接续 Chat" : "接收并新建 Chat", "accept", "primary", `data-id="${item.id}"`)}</div></article>`,
    )
    .join("")}</section>`;
}
function render() {
  devices.reconcile();
  const active = document.activeElement;
  const focusId = active?.id;
  const focusAction = active?.dataset?.action;
  const focusData = active?.dataset?.id;
  const focusStage = active?.dataset?.stage;
  const focusMode = active?.dataset?.mode;
  const prompt = prototypeRoot?.querySelector("#prompt");
  if (prompt && prompt.dataset.chat)
    state.chats.find((c) => c.id === prompt.dataset.chat).draft = prompt.value;
  pendingViewState = {
    scrollTop: prototypeRoot?.querySelector("#messages")?.scrollTop || 0,
    focusId,
    focusAction,
    focusData,
    focusStage,
    focusMode,
  };
  const markup = `<a class="skip-link" href="#main">跳到主要内容</a><div class="app-shell">${sidebar()}<main id="main">${header()}${platform.settingsViews.includes(state.view) ? platform.settingsView() : { stage: stageUI.page, chat: chatView, overview, materials: materialsView, members: membersView, inbox: inboxView, "project-sync": projects.page, ...platform.pages }[state.view]()}</main></div><dialog id="modal" aria-labelledby="modal-title"></dialog><div id="status" class="toast" role="status" aria-live="polite"></div>`;
  publishMarkup(markup);
}

export function restorePrototypeView() {
  if (!prototypeRoot || !pendingViewState) return;
  const { scrollTop, focusId, focusAction, focusData, focusStage, focusMode } = pendingViewState;
  pendingViewState = null;
  const messages = prototypeRoot.querySelector("#messages");
  if (messages) messages.scrollTop = scrollTop;
  if (focusId) prototypeRoot.querySelector(`#${CSS.escape(focusId)}`)?.focus();
  else if (focusAction) {
    const target = [...prototypeRoot.querySelectorAll("[data-action]")].find(
      (element) =>
        element.dataset.action === focusAction &&
        element.dataset.id === focusData &&
        element.dataset.stage === focusStage &&
        element.dataset.mode === focusMode,
    );
    target?.focus();
  }
}

function openChat(id) {
  state.chat = id;
  if (current().projectId) state.activeProject = current().projectId;
  state.stage = current().stage;
  state.view = "chat";
  if (current().project) {
    state.projectExpanded = true;
    if (current().stage) state.stageExpanded[current().stage] = true;
  }
  state.mobile = false;
  persist();
  render();
}
function toast(text) {
  const e = document.querySelector("#status");
  e.textContent = text;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (e.textContent = ""), 4500);
}
function showModal(title, body) {
  const d = document.querySelector("#modal");
  if (!d.open) modalReturn = document.activeElement;
  d.innerHTML = `<div class="modal-heading"><h2 id="modal-title">${title}</h2>${button(icon("x"), "close", "icon-button", 'aria-label="关闭对话框"')}</div>${body}`;
  d.showModal();
  d.addEventListener(
    "close",
    () => modalReturn?.isConnected && modalReturn.focus(),
    { once: true },
  );
}
function closeModal() {
  document.querySelector("#modal").close();
  if (modalReturn?.isConnected) modalReturn.focus();
}
const stageOptions = (n = 0) =>
  `<option value="0">不指定阶段</option>${stages.map((s, i) => `<option value="${i + 1}" ${n === i + 1 ? "selected" : ""}>${stageLabel(i + 1)}</option>`).join("")}`;
function newModal(n) {
  showModal(
    "开始一段新的 Chat",
    `<form data-form="new"><label class="field">对话名称<input name="title" placeholder="你想推进什么工作？" required maxlength="100"></label><label class="field">归属<select name="project"><option value="project">${esc(project().name)} 项目</option><option value="personal">独立 Chat · 不属于项目</option></select></label><label class="field" id="stage-field">工作阶段<select name="stage">${stageOptions(n || 0)}</select></label><p class="helper">默认私有。可以从任意适用阶段开始，无需先完成其他阶段。</p><div class="modal-actions">${button("取消", "close")}<button class="btn primary">创建 Chat</button></div></form>`,
  );
}
function inputModal() {
  const c = current();
  const ms = state.materials.filter((m) =>
    c.project
      ? ((m.project || (m.stage && m.stage === c.stage)) &&
          m.projectId === c.projectId) ||
        m.chats?.includes(c.id)
      : m.chats?.includes(c.id),
  );
  showModal(
    "选择这次工作的输入",
    `<p class="helper">只带入你选定的物料版本。其他阶段的 Chat 历史不会自动加入。</p><form data-form="inputs"><div class="choice-list">${ms.map((m) => `<label class="choice"><input type="checkbox" name="input" value="${m.id}" ${c.inputs.includes(m.id) ? "checked" : ""}><span><strong>${esc(m.name)}</strong><small>${esc(m.version)} · ${m.stage ? stageLabel(m.stage) : "当前 Chat"}</small></span></label>`).join("") || '<p class="empty-small">当前没有可选物料，请先添加。</p>'}</div><div class="modal-actions">${button("取消", "close")}<button class="btn primary">应用所选输入</button></div></form>`,
  );
}
function publishModal() {
  const c = current();
  if (!c.project) {
    toast("独立 Chat 的物料仅属于本 Chat。请先创建项目内的工作。");
    return;
  }
  showModal(
    c.stage ? "发布阶段成果" : "发布项目成果",
    `<p class="helper">先确认成果和文件草稿。通过仓库同步后，同事再手动选入；不会自动推进阶段。</p><form data-form="publish"><label class="field">成果名称<input name="name" value="${esc(c.title)} · 工作成果" required></label><label class="field">成果摘要<textarea name="summary" required rows="3" placeholder="记录已确认结论、边界及开放问题…"></textarea></label><label class="choice"><input type="checkbox" name="handoff" id="handoff-toggle"><span><strong>同时请求其他阶段接手</strong><small>选择接手阶段和负责人</small></span></label><div id="handoff-fields" hidden><label class="field">目标阶段<select name="stage">${stageOptions(c.stage === stages.length ? stages.length - 1 : c.stage + 1)}</select></label><label class="field">接手人<select name="person"><option>Yawei Wang</option><option>Li Chen</option><option>Ming Wei</option></select></label></div><p class="helper">成果与交接记录将生成仓库待提交文件（演示）。未配置 Git 时先保留本机；不自动提交或推送。</p><div class="modal-actions">${button("取消", "close")}<button class="btn primary">生成文件草稿</button></div></form>`,
  );
}
function materialModal(id) {
  const m = material(id);
  showModal(
    esc(m.name),
    `<div class="row">${badge(m.type)}${badge(m.status, m.status === "已确认" ? "green" : "")}${badge(m.version)}</div><p class="document-preview">${esc(m.desc)}</p><dl class="detail-list"><dt>来源</dt><dd>${esc(m.source)}</dd><dt>负责人</dt><dd>${esc(m.owner)}</dd><dt>关联位置</dt><dd>${m.project ? esc(projectName(m.projectId)) + " · " : ""}${m.stage ? stageLabel(m.stage) : m.project ? "项目物料" : "仅 Chat"}${m.chats?.length ? " · " + m.chats.length + " 条 Chat" : ""}</dd></dl><p class="helper">这是物料引用预览。Connector 的实际读取与编辑能力后续接入。</p><div class="modal-actions">${button("关闭", "close")}${button("编辑关联", "associate", "", `data-id="${m.id}"`)}</div>`,
  );
}
function associateModal(id) {
  const m = material(id),
    independent = !m.project && !m.stage && (m.chats || []).some((id) => !state.chats.find((chat) => chat.id === id)?.project);
  showModal(
    "编辑物料关联",
    `<p class="helper">${independent ? "独立 Chat 的物料仅属于本 Chat。" : "同一物料可以同时关联多个层级。关联不代表自动带入 Agent。"}</p><form data-form="associate" data-id="${m.id}"><label class="choice"><input name="project" type="checkbox" ${m.project ? "checked" : ""} ${independent ? "disabled" : ""}><span>${esc(project().name)} 项目</span></label><label class="field">阶段<select name="stage" ${independent ? "disabled" : ""}>${stageOptions(m.stage)}</select></label>${state.view !== "chat" && !independent ? `<fieldset class="choice-list"><legend>关联 Chat（本机）</legend>${state.chats.filter((c) => c.projectId === state.activeProject).map((c) => `<label class="choice"><input type="checkbox" name="linkedChat" value="${c.id}" ${m.chats?.includes(c.id) ? "checked" : ""}><span>${esc(c.title)}</span></label>`).join("")}</fieldset>` : ""}${state.view === "chat" ? `<label class="choice"><input name="chat" type="checkbox" ${m.chats?.includes(state.chat) ? "checked" : ""} ${independent ? "disabled" : ""}><span>当前 Chat · ${esc(current().title)}</span></label>` : ""}<div class="modal-actions">${button("取消", "close")}<button class="btn primary">保存关联</button></div></form>`,
  );
}
function addMaterial() {
  showModal(
    "添加物料",
    `<p class="helper">通过 Connector 逐步扩展物料来源。本次仅创建演示引用，不连接外部软件。</p><form data-form="add-material"><label class="field">物料类型<select name="type"><option>文档</option><option>Figma</option><option>Git Repo</option><option>笔记</option></select></label><label class="field">名称<input name="name" required maxlength="120" placeholder="例如：自动重试需求文档"></label><label class="field">来源链接或说明<input name="source" placeholder="文件、设计稿、仓库或笔记的引用"></label><p class="helper">${state.view === "chat" && !current().project ? "当前为独立 Chat：物料仅关联本 Chat。" : "将关联到当前 Project；在 Stage / Chat 内添加时同时关联当前阶段；在 Chat 内也关联当前 Chat。"}</p><div class="modal-actions">${button("取消", "close")}<button class="btn primary">添加引用</button></div></form>`,
  );
}
const devices = createDevicesUI({ state, current, esc, icon, button, badge, showModal, closeModal, persist, render, toast });
const chatTools = createChatTools({ state, current, project, esc, icon, button, badge, persist, render, toast });
const stageUI = createStageUI({ testingSummary: devices.stageSummary, state, project, stages, stageHints, esc, icon, button, badge, materialRow, materialCards, showModal, closeModal, persist, render, toast });
const projects = createProjectUI({
  state,
  current,
  project,
  esc,
  icon,
  button,
  badge,
  stages,
  stageLabel,
  showModal,
  closeModal,
  persist,
  render,
  toast,
});
const platform = createPlatformUI({
  devicePage: devices.page,
  project,
  projectName,
  state,
  current,
  esc,
  icon,
  button,
  badge,
  material,
  stageLabel,
  showModal,
  closeModal,
  persist,
  render,
  toast,
  openChat,
});
export function mountLegacyPrototype(root, onMarkup) {
  prototypeRoot = root;
  publishMarkup = onMarkup;
root.addEventListener("click", (e) => {
  const b = e.target.closest("[data-action]");
  if (!b) return;
  const a = b.dataset.action,
    c = current();
  if (
    state.view === "chat" &&
    c?.archived &&
    [
      "inputs",
      "attachments",
      "remove-attachment",
      "approve",
      "publish",
      "add-material",
      "associate",
      "share",
      "schedule-new",
      "browser-control",
      "browser-run",
    ].includes(a)
  ) {
    toast("此 Chat 已归档，请先恢复。");
    return;
  }
  if (devices.action(a, b)) return;
  if (chatTools.action(a, b)) return;
  if (stageUI.action(a, b)) return;
  if (projects.action(a, b)) return;
  if (platform.action(a, b)) return;
  if (["overview", "members", "materials", "inbox"].includes(a)) {
    state.view = a;
    state.mobile = false;
    state.query = "";
    render();
    return;
  }
  if (a === "chat") return openChat(b.dataset.id);
  if (a === "new")
    return newModal(
      b.hasAttribute("data-stage")
        ? Number(b.dataset.stage)
        : state.view === "chat" && c?.projectId === state.activeProject
          ? c.stage
          : state.view === "stage" ? state.stage : 0,
    );
  if (a === "close") return closeModal();
  if (a === "menu") {
    state.mobile = !state.mobile;
    render();
    return;
  }
  if (a === "panel") {
    state.panel = state.tool === "context" ? !state.panel : true;
    state.tool = "context";
    render();
    return;
  }
  if (a === "attachments") return showModal("添加到当前 Chat", `<p class="helper">文件与图片默认只属于当前 Chat。之后可在物料关联中指定 Stage / Project。</p><div class="attachment-options">${button(icon("file") + " 选择阶段 / 项目物料", "inputs", "full") }<label class="field">选择文件或图片<input id="chat-files" type="file" multiple></label></div><p class="helper">原型只保存文件名称、类型和大小，不读取内容、不上传。真实 Harness 的可用格式由 Provider 能力决定。</p><div class="modal-actions">${button("关闭", "close")}</div>`);
  if (a === "remove-attachment") { c.inputs = c.inputs.filter((id) => id !== b.dataset.id); persist(); render(); toast("已移除本次输入，附件记录仍保留在 Chat 物料中。"); return; }
  if (a === "inputs") return inputModal();
  if (a === "material") return materialModal(b.dataset.id);
  if (a === "associate") return associateModal(b.dataset.id);
  if (a === "add-material") return addMaterial();
  if (a === "publish") return publishModal();
  if (a === "approve") {
    c.planApproved = true;
    persist();
    render();
    toast("计划已确认（演示）。尚未执行代码修改。");
    return;
  }
  if (a === "plan")
    return showModal(
      "安全重试 · 实现计划",
      `<p class="document-preview">先确认服务端幂等键；对超时和 502 添加最多三次退避重试；请求已处理但响应丢失时不重复创建服务。补充失败注入与恢复验证。</p><p class="helper">输入：产品合同 v3、验收合同 v2。计划确认与实际执行是不同动作。</p><div class="modal-actions">${button("关闭", "close")}</div>`,
    );
  if (a === "runner")
    return showModal(
      "我的 Runner 与 Harness",
      `<div class="environment">${icon("laptop")}<strong>YW-MBP-16</strong>${badge("已连接", "green")}</div>${["Codex", "Claude", "Copilot"].map((h) => `<div class="tool-line"><strong>${h}</strong><span>已配置 · 演示状态</span></div>`).join("")}<p class="helper">由你在各自工具中手动登录与配置模型。</p><label class="choice"><input id="awake" type="checkbox" ${state.awake ? "checked" : ""}><span>运行期间阻止自动闲置休眠<small>仅演示设置，不修改本机电源策略。</small></span></label><div class="modal-actions">${button("完成", "close")}</div>`,
    );
  if (a === "search")
    return showModal(
      "搜索我的 Chat",
      `<label class="field">关键词<input id="chat-search" placeholder="搜索对话名称"></label><div id="chat-search-results">${state.chats.map(chatNav).join("")}</div>`,
    );
  if (a === "accept") {
    const item = state.inbox.find((x) => x.id === b.dataset.id);
    if (item.chat) return openChat(item.chat);
    showModal(
      "确认接手与输入",
      `<p class="helper">${esc(item.title)} · ${stageLabel(item.stage)}。只带入你勾选的成果版本。</p><form data-form="accept" data-id="${item.id}"><div class="choice-list">${item.inputs
        .map((id) => {
          const m = material(id);
          return `<label class="choice"><input type="checkbox" name="input" value="${id}" checked><span><strong>${esc(m.name)}</strong><small>${esc(m.version)}</small></span></label>`;
        })
        .join(
          "",
        )}</div><label class="field">使用我的 Harness<select name="harness"><option>Codex</option><option>Claude</option><option>Copilot</option></select></label><p class="helper">将在你的私有 Chat 中接续。不会自动启动 Agent 或复制对方的凭据与完整会话。</p><div class="modal-actions">${button("取消", "close")}<button class="btn primary">确认并创建 Chat</button></div></form>`,
    );
  }
});
root.addEventListener("change", (e) => {
  if (e.target.id === "chat-files") {
    const c = current();
    for (const file of e.target.files) {
      const m = attachmentMaterial(file, c, "attachment-" + crypto.randomUUID());
      state.materials.unshift(m); c.inputs.push(m.id);
    }
    closeModal(); persist(); render(); toast("已添加附件信息到当前 Chat；原型未读取或上传文件。"); return;
  }
  if (devices.change(e.target)) return;
  if (projects.change(e.target)) return;
  if (platform.change(e.target)) return;
  if (e.target.id === "handoff-toggle")
    document.querySelector("#handoff-fields").hidden = !e.target.checked;
  if (e.target.name === "project" && e.target.closest('[data-form="new"]'))
    document.querySelector("#stage-field").hidden =
      e.target.value === "personal";
  if (e.target.id === "awake") {
    state.awake = e.target.checked;
    persist();
  }
});
root.addEventListener("input", (e) => {
  chatTools.input(e.target);
  if (e.target.id === "prompt") {
    current().draft = e.target.value;
    persist();
  }
  if (e.target.id === "material-search") {
    state.query = e.target.value;
    document.querySelector("#material-results").innerHTML = state.view === "stage" ? materialCards(stageMaterials(state.materials, state.activeProject, state.stage)) : materialCards();
  }
  if (e.target.id === "chat-search")
    document.querySelector("#chat-search-results").innerHTML = state.chats
      .filter((c) => c.title.includes(e.target.value))
      .map(chatNav)
      .join("");
});
root.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target,
    data = new FormData(f),
    kind = f.dataset.form,
    c = current();
  if (devices.submit(f, data)) return;
  if (chatTools.submit(f, data)) return;
  if (stageUI.submit(f, data)) return;
  if (projects.submit(f, data)) return;
  if (platform.submit(f, data)) return;
  if (f.id === "composer") {
    const issue = platform.executionIssue(c);
    if (issue) {
      toast(issue);
      return;
    }
    const text = data.get("prompt").trim();
    if (!text) return;
    c.messages.push(
      { who: "user", text },
      {
        who: "agent",
        harness: c.harness,
        text: `这是 ${c.harness} 的演示回复。\n\n我会围绕“${text}”继续${c.stage ? stages[c.stage - 1] : "当前"}工作，使用你选定的 ${c.inputs.length} 项输入。你可以先检查依据，再通过右侧发布成果或请求其他阶段接手。\n\n尚未调用真实 Harness，也未修改仓库或外部物料。`,
      },
    );
    c.draft = "";
    f.querySelector("#prompt").value = "";
    persist();
    render();
    document.querySelector("#messages").scrollTop = 1e9;
    document.querySelector("#prompt").focus();
    return;
  }
  if (kind === "accept") {
    const item = state.inbox.find((x) => x.id === f.dataset.id),
      id = "chat-" + Date.now();
    state.chats.unshift({
      id,
      title: item.title,
      project: true,
      projectId: item.projectId,
      stage: item.stage,
      harness: data.get("harness"),
      environment: "local",
      providerId:
        state.providers.find(
          (p) =>
            p.enabled &&
            p.environment === "local" &&
            p.harness === data.get("harness"),
        )?.id || "",
      shared: false,
      inputs: data.getAll("input"),
      messages: [
        {
          who: "agent",
          text: "已接收你明确选定的成果。你可以先核对输入，再开始本阶段工作；这里不会自动执行 Agent。",
        },
      ],
    });
    item.accepted = true;
    item.chat = id;
    closeModal();
    persist();
    openChat(id);
    toast("已接收所选成果并创建私有 Chat（演示）");
    return;
  }
  if (kind === "new") {
    if (!String(data.get("title")).trim()) return;
    const id = "chat-" + Date.now(),
      project = data.get("project") === "project";
    state.chats.unshift({
      id,
      title: data.get("title").trim(),
      project,
      projectId: project ? state.activeProject : null,
      stage: project ? Number(data.get("stage")) : 0,
      shared: false,
      harness: "Codex",
      environment: "local",
      providerId:
        state.providers.find(
          (p) =>
            p.enabled && p.environment === "local" && p.harness === "Codex",
        )?.id || "",
      inputs: [],
      messages: [],
    });
    closeModal();
    persist();
    openChat(id);
    return;
  }
  if (kind === "inputs") {
    c.inputs = data.getAll("input");
    closeModal();
    persist();
    render();
    toast("已更新本次输入；未选择的物料不会自动带入。");
    return;
  }
  if (kind === "publish") {
    if (!String(data.get("name")).trim() || !String(data.get("summary")).trim())
      return;
    const id = "material-" + Date.now();
    state.materials.unshift({
      id,
      name: data.get("name").trim(),
      type: "文档",
      version: "v1",
      owner: "Yawei",
      stage: c.stage,
      project: true,
      projectId: c.projectId,
      syncState: "local-draft",
      chats: [c.id],
      status: "已确认",
      desc: data.get("summary").trim(),
      source: stageDirectory(project(), c.stage) + "/" + id + ".md（本机草稿）",
    });
    c.messages.push({
      who: "agent",
      harness: c.harness,
      text:
        "已生成阶段成果文件草稿：" +
        data.get("name") +
        "。提交到仓库后，其他成员才能获取；本原型不会执行 Git 操作。",
      card: "published",
    });
    projects.queue(c.stage, material(id));
    if (data.get("handoff")) {
      state.inbox.unshift({
        id: "handoff-" + Date.now(),
        title: data.get("name"),
        from: "Yawei → " + data.get("person"),
        projectId: c.projectId,
        syncState: "local-draft",
        stage: Number(data.get("stage")),
        inputs: [id],
        accepted: false,
      });
      projects.queueHandoff(state.inbox[0]);
    }
    closeModal();
    persist();
    render();
    toast(
      data.get("handoff")
        ? "成果与交接文件草稿已生成，请到项目同步中检查。"
        : "成果文件草稿已生成，尚未提交到仓库。",
    );
    return;
  }
  if (kind === "associate") {
    const m = material(f.dataset.id),
      independent = !m.project && !m.stage && (m.chats || []).some((id) => !state.chats.find((chat) => chat.id === id)?.project),
      attach = !!data.get("chat");
    if (independent && (!m.project || attach)) {
      m.chats = [...new Set([...(m.chats || []), c.id])];
      if (data.get("project") || Number(data.get("stage"))) {
        toast("独立 Chat 的物料不能自动归属项目或阶段。");
        return;
      }
    } else {
      m.project = !!data.get("project");
      m.projectId = m.project || Number(data.get("stage")) ? state.activeProject : m.projectId;
      m.stage = Number(data.get("stage"));
      if (state.view === "chat")
        m.chats = attach
          ? [...new Set([...(m.chats || []), c.id])]
          : (m.chats || []).filter((id) => id !== c.id);
      else if (!independent) m.chats = data.getAll("linkedChat");
    }
    closeModal();
    persist();
    render();
    toast("已保存关联；Agent 输入保持原来的选择。");
    return;
  }
  if (kind === "add-material") {
    if (!String(data.get("name")).trim()) return;
    const inChat = state.view === "chat",
      project = !inChat || c.project;
    state.materials.unshift({
      id: "material-" + Date.now(),
      name: data.get("name").trim(),
      type: data.get("type"),
      version: "v1",
      owner: "Yawei",
      stage: project ? (inChat ? c.stage : state.view === "stage" ? state.stage : 0) : 0,
      project,
      projectId: project ? state.activeProject : null,
      chats: inChat ? [c.id] : [],
      status: "参考资料",
      desc: "用户添加的演示物料引用。",
      source: data.get("source") || "手动添加 · 演示",
    });
    closeModal();
    persist();
    render();
    toast("已添加物料引用，尚未读取外部内容。");
  }
});

  render();
  return () => {
    prototypeRoot = null;
    pendingViewState = null;
    publishMarkup = () => {};
  };
}
