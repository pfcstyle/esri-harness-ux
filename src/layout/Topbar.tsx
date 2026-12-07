import { useApp } from "../app/AppContext";
import { STAGES, stageLabel } from "../app/model";
import { Avatar, Button } from "../components/Controls";

const viewNames: Record<string, string> = {
  overview: "项目概览",
  members: "项目成员",
  materials: "项目物料",
  inbox: "待我处理",
  "project-sync": "配置与同步",
  providers: "Providers",
  environments: "连接环境",
  schedules: "定时任务",
  "browser-settings": "Browser / BrowserUse",
  "runner-settings": "本机与休眠",
  devices: "Devices 与测试套件",
  archived: "已归档 Chat",
  stage: "阶段概览",
};

export function Topbar() {
  const { state, dispatch } = useApp();
  const chat = state.chats.find((item) => item.id === state.activeChatId);
  const project = state.projects.find(
    (item) => item.id === (chat?.projectId || state.activeProjectId),
  );
  const trail =
    state.view === "chat"
      ? chat?.projectId
        ? stageLabel(chat.stage)
        : "我的对话"
      : viewNames[state.view] || STAGES[state.stage - 1];
  return (
    <header className="topbar">
      <Button
        variant="icon-button mobile-only"
        icon="menu"
        aria-label="切换导航"
        onClick={() =>
          dispatch({
            type: "patch",
            patch: { mobileNavOpen: !state.mobileNavOpen },
          })
        }
      />
      <div className="breadcrumb">
        <button
          onClick={() =>
            dispatch({ type: "patch", patch: { view: "overview" } })
          }
        >
          {chat?.projectId || state.view !== "chat"
            ? project?.name
            : "独立 Chat"}
        </button>
        <span>/</span>
        <span>{trail}</span>
      </div>
      <div className="top-actions">
        <span className="demo-dot" />
        <span className="demo-label">交互原型 · 演示数据</span>
        <Avatar />
      </div>
    </header>
  );
}
