import { useApp } from "../app/AppContext";
import { STAGES, type View } from "../app/model";
import { Avatar, Button } from "../components/Controls";
import { Icon } from "../components/Icon";

const settingsLinks: Array<{
  view: View;
  label: string;
  icon: "bot" | "network" | "tasks" | "browser" | "moon" | "phone" | "archive";
}> = [
  { view: "providers", label: "Providers", icon: "bot" },
  { view: "environments", label: "连接环境", icon: "network" },
  { view: "schedules", label: "定时任务", icon: "tasks" },
  { view: "browser-settings", label: "Browser / BrowserUse", icon: "browser" },
  { view: "runner-settings", label: "本机与休眠", icon: "moon" },
  { view: "devices", label: "Devices / 测试套件", icon: "phone" },
  { view: "archived", label: "已归档 Chat", icon: "archive" },
];

export function Sidebar() {
  const { state, dispatch } = useApp();
  const project = state.projects.find(
    (item) => item.id === state.activeProjectId,
  )!;
  const activeChats = state.chats.filter((chat) => !chat.archived);
  const navigate = (view: View) =>
    dispatch({ type: "patch", patch: { view, mobileNavOpen: false } });

  return (
    <aside
      className={`sidebar ${state.mobileNavOpen ? "open" : ""}`}
      aria-label="主导航"
    >
      <div className="brand">
        <span className="brand-mark">✦</span>Esri Harness <small>PREVIEW</small>
      </div>
      <Button
        variant="new-chat"
        icon="plus"
        onClick={() =>
          dispatch({ type: "patch", patch: { dialog: { kind: "new-chat" } } })
        }
      >
        新建 Chat
      </Button>
      <button
        className={`nav-line ${state.view === "inbox" ? "active" : ""}`}
        onClick={() => navigate("inbox")}
      >
        <Icon name="bell" />
        待我处理{" "}
        <span className="count">
          {state.inbox.filter((item) => !item.accepted).length}
        </span>
      </button>
      <div className="sidebar-scroll">
        <div className="nav-label">
          PROJECT{" "}
          <span className="row">
            <Button
              variant="icon-button"
              icon="plus"
              aria-label="创建 Project"
              onClick={() =>
                dispatch({
                  type: "patch",
                  patch: { dialog: { kind: "project-create" } },
                })
              }
            />
            <Button
              variant="icon-button"
              icon="search"
              aria-label="搜索 Chat"
              onClick={() =>
                dispatch({
                  type: "patch",
                  patch: { dialog: { kind: "chat-search" } },
                })
              }
            />
          </span>
        </div>
        <label className="project-switcher">
          <span className="sr-only">选择 Project</span>
          <select
            value={state.activeProjectId}
            onChange={(event) =>
              dispatch({
                type: "patch",
                patch: {
                  activeProjectId: event.target.value,
                  view: "overview",
                },
              })
            }
          >
            {state.projects.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <div className="project-tree-heading">
          <button className="project-name" onClick={() => navigate("overview")}>
            <span className="project-symbol">
              {project.name.slice(0, 1).toUpperCase()}
            </span>
            <span>
              <strong>{project.name}</strong>
              <small>Git + Figma · 本机工作台</small>
            </span>
          </button>
          <Button
            variant={`icon-button disclosure ${state.projectExpanded ? "expanded" : ""}`}
            icon="chevron"
            aria-label={state.projectExpanded ? "收起项目" : "展开项目"}
            aria-expanded={state.projectExpanded}
            onClick={() =>
              dispatch({
                type: "patch",
                patch: { projectExpanded: !state.projectExpanded },
              })
            }
          />
        </div>
        {state.projectExpanded && (
          <div id="project-tree">
            <div className="project-tools">
              {(
                [
                  ["materials", "物料"],
                  ["members", "协作"],
                  ["overview", "概览"],
                  ["project-sync", "同步"],
                ] as Array<[View, string]>
              ).map(([view, label]) => (
                <Button
                  key={view}
                  className={state.view === view ? "selected" : ""}
                  onClick={() => navigate(view)}
                >
                  {label}
                </Button>
              ))}
            </div>
            <div className="nav-label stage-tree-label">
              工作阶段 <span>按需协作</span>
            </div>
            <nav className="stage-nav" aria-label="项目阶段">
              {STAGES.map((name, index) => {
                const stage = index + 1;
                const chats = activeChats.filter(
                  (chat) =>
                    chat.projectId === project.id && chat.stage === stage,
                );
                const expanded = state.expandedStages.includes(stage);
                return (
                  <div className="stage-group" key={stage}>
                    <div className="stage-tree-row">
                      <Button
                        variant={`icon-button stage-disclosure ${expanded ? "expanded" : ""}`}
                        icon="chevron"
                        aria-label={`${expanded ? "收起" : "展开"} ${name} 的 Chat`}
                        aria-expanded={expanded}
                        onClick={() =>
                          dispatch({
                            type: "patch",
                            patch: {
                              expandedStages: expanded
                                ? state.expandedStages.filter(
                                    (item) => item !== stage,
                                  )
                                : [...state.expandedStages, stage],
                            },
                          })
                        }
                      />
                      <button
                        className={`stage-item ${state.stage === stage && state.view === "stage" ? "active" : ""}`}
                        onClick={() =>
                          dispatch({
                            type: "patch",
                            patch: {
                              stage: stage as 1 | 2 | 3 | 4 | 5 | 6,
                              view: "stage",
                              stageTab: "overview",
                              mobileNavOpen: false,
                            },
                          })
                        }
                      >
                        <span className="stage-number">
                          {String(stage).padStart(2, "0")}
                        </span>
                        <span className="stage-name">{name}</span>
                        <span className="count">{chats.length || "·"}</span>
                      </button>
                    </div>
                    {expanded && (
                      <div className="stage-chats">
                        {chats.map((chat) => (
                          <button
                            key={chat.id}
                            className={`chat-nav ${state.activeChatId === chat.id && state.view === "chat" ? "selected" : ""}`}
                            onClick={() =>
                              dispatch({
                                type: "patch",
                                patch: {
                                  activeChatId: chat.id,
                                  view: "chat",
                                  mobileNavOpen: false,
                                },
                              })
                            }
                          >
                            <Icon
                              name={chat.shared ? "users" : "message"}
                              size={14}
                            />
                            <span>{chat.title}</span>
                          </button>
                        ))}
                        <Button
                          className="tree-new"
                          icon="plus"
                          onClick={() =>
                            dispatch({
                              type: "patch",
                              patch: {
                                dialog: { kind: "new-chat", id: String(stage) },
                              },
                            })
                          }
                        >
                          新建 Chat
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
            {activeChats.some(
              (chat) => chat.projectId === project.id && chat.stage === 0,
            ) && (
              <>
                <div className="nav-label">项目 CHAT</div>
                {activeChats
                  .filter(
                    (chat) => chat.projectId === project.id && chat.stage === 0,
                  )
                  .map((chat) => (
                    <ChatLink key={chat.id} id={chat.id} title={chat.title} />
                  ))}
              </>
            )}
          </div>
        )}
        <div className="nav-label">独立 CHAT</div>
        {activeChats
          .filter((chat) => !chat.projectId)
          .map((chat) => (
            <ChatLink key={chat.id} id={chat.id} title={chat.title} />
          ))}
      </div>
      <div className="sidebar-utilities">
        <Button
          className="utility-link"
          icon="settings"
          onClick={() => navigate("providers")}
        >
          Settings
        </Button>
      </div>
      <div className="sidebar-bottom">
        <div className="account">
          <Avatar />
          <span>
            <strong>Yawei Wang</strong>
            <small>Microsoft Entra ID</small>
          </span>
        </div>
      </div>
    </aside>
  );
}

function ChatLink({ id, title }: { id: string; title: string }) {
  const { state, dispatch } = useApp();
  const chat = state.chats.find((item) => item.id === id);
  return (
    <button
      className={`chat-nav ${state.activeChatId === id && state.view === "chat" ? "selected" : ""}`}
      onClick={() =>
        dispatch({
          type: "patch",
          patch: { activeChatId: id, view: "chat", mobileNavOpen: false },
        })
      }
    >
      <Icon name={chat?.shared ? "users" : "message"} size={14} />
      <span>{title}</span>
    </button>
  );
}

export const SETTINGS_LINKS = settingsLinks;
