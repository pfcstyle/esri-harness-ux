import { executionIssue } from "./platform-state.js";

export const TEST_PROFILES = {
  browser: { name: "Browser · Playwright", platform: "Browser", hosts: ["macos", "windows", "linux"], components: "Playwright、所选浏览器、项目测试依赖" },
  android: { name: "Mobile · Android", platform: "Mobile", hosts: ["macos", "windows", "linux"], components: "Android SDK / ADB、Emulator、Appium / UiAutomator2、Agent 设备适配器" },
  ios: { name: "Mobile · iOS", platform: "Mobile", hosts: ["macos"], components: "Xcode / Simulator、Appium / XCUITest、Agent 设备适配器" },
  electron: { name: "Desktop · Electron", platform: "Desktop", hosts: ["macos", "windows", "linux"], components: "Playwright Electron adapter、可运行应用、项目测试依赖" },
  windows: { name: "Desktop · Windows Native", platform: "Desktop", hosts: ["windows"], components: "Windows UIA / 项目确认的驱动、.NET（按项目）、桌面 Agent adapter" },
  macos: { name: "Desktop · macOS Native（适配待验证）", platform: "Desktop", hosts: ["macos"], components: "macOS Accessibility / 项目确认的驱动、桌面 Agent adapter", pending: true },
};
export function createDeviceState(saved = {}) {
  return {
    devices: saved.devices || [
      { id: "browser-demo", name: "Chromium · 本机", profile: "browser", environment: "local", target: "http://localhost:3000", running: true },
      { id: "android-demo", name: "Pixel · Android Emulator", profile: "android", environment: "local", target: "Android Emulator（示例）", running: false },
      { id: "ios-demo", name: "iPhone · iOS Simulator", profile: "ios", environment: "local", target: "iOS Simulator（示例）", running: false },
      { id: "desktop-demo", name: "本机 Electron 应用", profile: "electron", environment: "local", target: "项目应用路径（示例）", running: false },
      { id: "windows-demo", name: "Windows 桌面应用", profile: "windows", environment: "lan-demo", target: "Windows 应用标识（示例）", running: false },
    ],
    testSuites: saved.testSuites || {},
    testHostPlatforms: saved.testHostPlatforms || { local: "macos", "lan-demo": "windows", "ssh-demo": "linux" },
  };
}
export const suiteKey = (device) => `${device.environment}:${device.profile}`;
export function suiteIssue(state, device) {
  const env = state.environments.find((e) => e.id === device.environment), profile = TEST_PROFILES[device.profile];
  if (!env?.connected) return "执行环境未连接";
  if (!profile) return "测试适配器不可用";
  if (profile.pending) return "此平台适配器待验证";
  const host = state.testHostPlatforms[env.id];
  if (!host) return "请先确认执行主机系统";
  if (!profile.hosts.includes(host)) return "测试套件与执行主机系统不兼容";
  return "";
}
export function deviceControlIssue(state, chat, device) {
  if (!device) return "请先选择测试目标";
  if (device.environment !== chat.environment) return "测试目标与 Chat 执行环境不一致";
  if (chat.archived) return "Chat 已归档";
  const issue = suiteIssue(state, device) || executionIssue(state, chat);
  if (issue) return issue;
  if (!state.testSuites[suiteKey(device)]?.installed) return "请按需安装测试套件";
  if (!device.running) return "请先启动测试目标";
  if (device.leasedBy && device.leasedBy !== chat.id) return "测试目标正由另一条 Chat 控制";
  return "";
}
export function hasDeviceGrant(chat, device) {
  return chat.deviceGrant?.device === device?.id && chat.deviceGrant?.environment === chat.environment;
}
