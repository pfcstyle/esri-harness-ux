// Local prototype state only. No sockets, SSH sessions, timers or agent processes.
export function createPlatformState(saved = {}) {
  return {
    projectExpanded: saved.projectExpanded ?? true,
    stageExpanded: saved.stageExpanded || { 6: true },
    tool: "context",
    environments: saved.environments || [
      {
        id: "local",
        name: "本机 · YW-MBP-16",
        type: "local",
        address: "此 Mac",
        connected: true,
      },
      {
        id: "lan-demo",
        name: "办公室 Windows",
        type: "lan",
        address: "http://dev-win.internal:4310",
        connected: false,
      },
      {
        id: "ssh-demo",
        name: "Linux 开发机",
        type: "ssh",
        address: "dev-linux.internal",
        user: "yawei",
        port: 22,
        identity: "~/.ssh/id_ed25519",
        connected: false,
      },
    ],
    providers: saved.providers || [
      {
        id: "codex-local",
        name: "Codex",
        harness: "Codex",
        model: "使用 CLI 当前配置",
        environment: "local",
        enabled: true,
      },
      {
        id: "claude-local",
        name: "Claude",
        harness: "Claude",
        model: "使用 CLI 当前配置",
        environment: "local",
        enabled: true,
      },
      {
        id: "copilot-local",
        name: "Copilot",
        harness: "Copilot",
        model: "使用 CLI 当前配置",
        environment: "local",
        enabled: true,
      },
    ],
    schedules: saved.schedules || [],
    lan: saved.lan || {
      enabled: false,
      address: "http://yw-mbp.internal:4310",
    },
  };
}
export function providersFor(state, environment) {
  return state.providers.filter(
    (p) => p.environment === environment && p.enabled,
  );
}
export function executionIssue(state, chat) {
  if (chat.archived) return "此 Chat 已归档，请先恢复。";
  const env = state.environments.find((e) => e.id === chat.environment);
  if (!env?.connected) return "所选环境未连接，请先到 Environments 中连接。";
  const provider = state.providers.find((p) => p.id === chat.providerId);
  if (!provider?.enabled || provider.environment !== chat.environment)
    return "请为当前环境选择可用的 Provider。";
  return "";
}
export function settleChat(chat, archived) {
  chat.archived = archived;
  chat.browserGranted = false;
}
export function switchEnvironment(state, chat, id) {
  chat.environment = id;
  chat.browserGranted = false;
  chat.browserChecked = false;
  const provider = providersFor(state, id)[0];
  chat.providerId = provider?.id || "";
  if (provider) chat.harness = provider.harness;
}
export function nextRun(task, now = new Date()) {
  if (!task.enabled) return null;
  if (task.cadence === "once") {
    const date = new Date(task.once);
    return Number.isFinite(+date) && date > now ? date : null;
  }
  const [hours, minutes] = task.time.split(":").map(Number);
  const date = new Date(now);
  date.setHours(hours, minutes, 0, 0);
  if (date <= now) date.setDate(date.getDate() + 1);
  while (
    (task.cadence === "weekdays" && [0, 6].includes(date.getDay())) ||
    (task.cadence === "weekly" && date.getDay() !== Number(task.weekday))
  )
    date.setDate(date.getDate() + 1);
  return date;
}
export function createScheduledChat(state, task, id) {
  const provider = state.providers.find((p) => p.id === task.providerId);
  const chat = {
    id,
    title: task.name + " · 定时演示",
    project: task.project,
    projectId: task.projectId || null,
    stage: task.stage,
    environment: task.environment,
    providerId: task.providerId,
    harness: provider?.harness || "Codex",
    shared: false,
    inputs: [...task.inputs],
    messages: [
      { who: "user", text: task.prompt },
      {
        who: "agent",
        harness: provider?.harness || "Codex",
        text: "这是一次手动触发的定时任务演示。只带入已选物料，没有调用真实 Agent，也没有建立后台定时器。",
      },
    ],
  };
  if (executionIssue(state, chat)) return null;
  state.chats.unshift(chat);
  task.lastRun = new Date().toISOString();
  return chat;
}
export function validHttpUrl(value) {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}
