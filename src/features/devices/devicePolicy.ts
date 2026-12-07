import type { AppState, Chat, Device } from "../../app/model";

interface TestProfile {
  label: string;
  hosts: Array<"macos" | "windows" | "linux">;
  pending?: boolean;
}

export const TEST_PROFILES: Record<Device["profile"], TestProfile> = {
  browser: {
    label: "Browser · Playwright",
    hosts: ["macos", "windows", "linux"],
  },
  android: { label: "Mobile · Android", hosts: ["macos", "windows", "linux"] },
  ios: { label: "Mobile · iOS", hosts: ["macos"] },
  electron: {
    label: "Desktop · Electron",
    hosts: ["macos", "windows", "linux"],
  },
  windows: { label: "Desktop · Windows Native", hosts: ["windows"] },
  macos: { label: "Desktop · macOS Native", hosts: ["macos"], pending: true },
};

export function suiteKey(device: Device): string {
  return `${device.environmentId}:${device.profile}`;
}

export function suiteIssue(state: AppState, device: Device): string {
  const environment = state.environments.find(
    (item) => item.id === device.environmentId,
  );
  const profile = TEST_PROFILES[device.profile];
  if (!environment?.connected) return "执行环境未连接";
  if (profile.pending) return "此平台适配器待验证";
  if (!profile.hosts.includes(environment.hostOs))
    return "测试套件与执行主机系统不兼容";
  return "";
}

export function deviceControlIssue(
  state: AppState,
  chat: Chat,
  device?: Device,
): string {
  if (!device) return "请先选择测试目标";
  if (device.environmentId !== chat.environmentId)
    return "测试目标与 Chat 执行环境不一致";
  if (chat.archived) return "Chat 已归档";
  const environment = state.environments.find(
    (item) => item.id === chat.environmentId,
  );
  const provider = state.providers.find((item) => item.id === chat.providerId);
  if (!environment?.connected) return "所选执行环境未连接";
  if (!provider?.enabled || provider.environmentId !== chat.environmentId)
    return "请先选择当前环境可用的 Provider";
  const issue = suiteIssue(state, device);
  if (issue) return issue;
  if (!state.testSuites[suiteKey(device)]?.installed)
    return "请按需安装测试套件";
  if (!device.running) return "请先启动测试目标";
  if (device.leasedBy && device.leasedBy !== chat.id)
    return "测试目标正由另一条 Chat 控制";
  return "";
}
