export const STAGES = [
  "产品分析",
  "原型设计",
  "视觉设计",
  "测试用例",
  "开发",
  "E2E Test",
] as const;

export type Stage = 1 | 2 | 3 | 4 | 5 | 6;
export type Harness = "Codex" | "Claude" | "Copilot";
export type View =
  | "chat"
  | "overview"
  | "stage"
  | "materials"
  | "members"
  | "inbox"
  | "project-sync"
  | "providers"
  | "environments"
  | "schedules"
  | "browser-settings"
  | "runner-settings"
  | "devices"
  | "archived";
export type Tool = "context" | "browser" | "files" | "terminal" | "devices";

export interface ProjectSource {
  remote: string;
  folder: string;
  figma: string;
  interval?: number;
  checkedAt?: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  repo?: { remote: string; branch: string; root: string };
  figma?: string;
  localPath?: string;
  stageSources: Partial<Record<Stage, ProjectSource>>;
}

export interface Message {
  id: string;
  role: "user" | "agent";
  text: string;
  harness?: Harness;
  createdAt: string;
  result?: { title: string; summary: string; materialId?: string };
}

export interface Chat {
  id: string;
  title: string;
  projectId: string | null;
  stage: Stage | 0;
  harness: Harness;
  providerId: string;
  environmentId: string;
  shared: boolean;
  archived: boolean;
  inputs: string[];
  messages: Message[];
  draft: string;
  browserUrl: string;
  browserMode: "browse" | "use";
  browserGranted: boolean;
  browserChecked: boolean;
  deviceId?: string;
  deviceGranted: boolean;
  planApproved: boolean;
}

export interface Material {
  id: string;
  name: string;
  type: "文档" | "Figma" | "Git Repo" | "笔记" | "文件" | "图片" | "测试记录";
  version: string;
  owner: string;
  projectId: string | null;
  stage: Stage | 0;
  chatIds: string[];
  status: string;
  description: string;
  source: string;
}

export interface Provider {
  id: string;
  name: string;
  harness: Harness;
  model: string;
  environmentId: string;
  enabled: boolean;
}

export interface Environment {
  id: string;
  name: string;
  type: "local" | "lan" | "ssh";
  address: string;
  connected: boolean;
  user?: string;
  port?: number;
  identity?: string;
  hostOs: "macos" | "windows" | "linux";
}

export interface Device {
  id: string;
  name: string;
  profile: "browser" | "android" | "ios" | "electron" | "windows" | "macos";
  environmentId: string;
  target: string;
  running: boolean;
  leasedBy?: string;
}

export interface Schedule {
  id: string;
  name: string;
  prompt: string;
  environmentId: string;
  providerId: string;
  projectId: string | null;
  stage: Stage | 0;
  cadence: "once" | "daily" | "weekdays" | "weekly";
  time: string;
  enabled: boolean;
  inputs: string[];
}

export interface Handoff {
  id: string;
  title: string;
  from: string;
  projectId: string;
  stage: Stage;
  inputs: string[];
  accepted: boolean;
}

export interface TestSuite {
  installed: boolean;
}

export interface AuxiliarySession {
  file: string;
  draft: string;
  commands: Array<{ command: string; output: string }>;
}

export interface AppState {
  projects: Project[];
  activeProjectId: string;
  chats: Chat[];
  activeChatId: string;
  materials: Material[];
  inbox: Handoff[];
  providers: Provider[];
  environments: Environment[];
  devices: Device[];
  testSuites: Record<string, TestSuite>;
  schedules: Schedule[];
  notifications: Array<{
    id: string;
    projectId: string;
    stage: Stage;
    title: string;
    recipients: string[];
    materialIds: string[];
  }>;
  projectFiles: Array<{
    id: string;
    path: string;
    title: string;
    content: string;
  }>;
  view: View;
  stage: Stage;
  stageTab: "overview" | "materials";
  projectExpanded: boolean;
  expandedStages: number[];
  mobileNavOpen: boolean;
  panelOpen: boolean;
  activeTool: Tool;
  search: string;
  settingsSection: View;
  dialog: { kind: string; id?: string } | null;
  toast: string;
  keepAwake: boolean;
  auxiliarySessions: Record<string, AuxiliarySession>;
}

export type Action =
  | { type: "patch"; patch: Partial<AppState> }
  | { type: "update-chat"; id: string; patch: Partial<Chat> }
  | { type: "update-project"; id: string; patch: Partial<Project> }
  | { type: "update-material"; id: string; patch: Partial<Material> }
  | { type: "update-provider"; id: string; patch: Partial<Provider> }
  | { type: "update-environment"; id: string; patch: Partial<Environment> }
  | { type: "update-device"; id: string; patch: Partial<Device> }
  | { type: "update-schedule"; id: string; patch: Partial<Schedule> }
  | { type: "add-chat"; chat: Chat }
  | { type: "add-material"; material: Material }
  | { type: "add-project"; project: Project }
  | { type: "add-provider"; provider: Provider }
  | { type: "add-environment"; environment: Environment }
  | { type: "add-device"; device: Device }
  | { type: "add-schedule"; schedule: Schedule }
  | { type: "add-handoff"; handoff: Handoff }
  | {
      type: "add-notification";
      notification: AppState["notifications"][number];
    }
  | { type: "add-project-file"; file: AppState["projectFiles"][number] };

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "patch":
      return { ...state, ...action.patch };
    case "update-chat":
      return {
        ...state,
        chats: state.chats.map((item) =>
          item.id === action.id ? { ...item, ...action.patch } : item,
        ),
      };
    case "update-project":
      return {
        ...state,
        projects: state.projects.map((item) =>
          item.id === action.id ? { ...item, ...action.patch } : item,
        ),
      };
    case "update-material":
      return {
        ...state,
        materials: state.materials.map((item) =>
          item.id === action.id ? { ...item, ...action.patch } : item,
        ),
      };
    case "update-provider":
      return {
        ...state,
        providers: state.providers.map((item) =>
          item.id === action.id ? { ...item, ...action.patch } : item,
        ),
      };
    case "update-environment":
      return {
        ...state,
        environments: state.environments.map((item) =>
          item.id === action.id ? { ...item, ...action.patch } : item,
        ),
      };
    case "update-device":
      return {
        ...state,
        devices: state.devices.map((item) =>
          item.id === action.id ? { ...item, ...action.patch } : item,
        ),
      };
    case "update-schedule":
      return {
        ...state,
        schedules: state.schedules.map((item) =>
          item.id === action.id ? { ...item, ...action.patch } : item,
        ),
      };
    case "add-chat":
      return { ...state, chats: [action.chat, ...state.chats] };
    case "add-material":
      return { ...state, materials: [action.material, ...state.materials] };
    case "add-project":
      return { ...state, projects: [...state.projects, action.project] };
    case "add-provider":
      return { ...state, providers: [...state.providers, action.provider] };
    case "add-environment":
      return {
        ...state,
        environments: [...state.environments, action.environment],
      };
    case "add-device":
      return { ...state, devices: [...state.devices, action.device] };
    case "add-schedule":
      return { ...state, schedules: [...state.schedules, action.schedule] };
    case "add-handoff":
      return { ...state, inbox: [action.handoff, ...state.inbox] };
    case "add-notification":
      return {
        ...state,
        notifications: [action.notification, ...state.notifications],
      };
    case "add-project-file":
      return { ...state, projectFiles: [action.file, ...state.projectFiles] };
  }
}

export function stageLabel(stage: number): string {
  return stage ? `Phase ${stage} · ${STAGES[stage - 1]}` : "未指定阶段";
}

export function projectChat(chat: Chat, projectId: string): boolean {
  return chat.projectId === projectId;
}
