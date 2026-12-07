import { useState, type FormEvent } from "react";
import { useApp } from "../../app/AppContext";
import {
  type AuxiliarySession,
  type Chat,
  type Device,
  type Tool,
} from "../../app/model";
import { Badge, Button } from "../../components/Controls";
import { Icon } from "../../components/Icon";
import {
  deviceControlIssue,
  suiteIssue,
  suiteKey,
} from "../devices/devicePolicy";

const tools: Array<{
  id: Tool;
  label: string;
  icon: "file" | "browser" | "folder" | "terminal" | "phone";
}> = [
  { id: "context", label: "上下文", icon: "file" },
  { id: "browser", label: "Browser", icon: "browser" },
  { id: "files", label: "Files", icon: "folder" },
  { id: "terminal", label: "Terminal", icon: "terminal" },
  { id: "devices", label: "Devices", icon: "phone" },
];

export function ToolRail() {
  const { state, dispatch } = useApp();
  return (
    <nav className="chat-tool-rail" aria-label="Chat 辅助工具">
      {tools.map((tool) => (
        <Button
          key={tool.id}
          className={`tool-rail-button ${state.panelOpen && state.activeTool === tool.id ? "selected" : ""}`}
          icon={tool.icon}
          aria-label={`${tool.label} 侧栏`}
          aria-pressed={state.panelOpen && state.activeTool === tool.id}
          title={tool.label}
          onClick={() =>
            dispatch({
              type: "patch",
              patch: {
                activeTool: tool.id,
                panelOpen:
                  state.panelOpen && state.activeTool === tool.id
                    ? false
                    : true,
              },
            })
          }
        >
          <span>{tool.label}</span>
        </Button>
      ))}
    </nav>
  );
}

export function ContextPanel({ chat, work }: { chat: Chat; work?: string }) {
  const { state, dispatch } = useApp();
  const materials = state.materials.filter((material) =>
    material.chatIds.includes(chat.id),
  );
  const inputs = chat.inputs
    .map((id) => state.materials.find((material) => material.id === id))
    .filter((item) => item);
  const env = state.environments.find((item) => item.id === chat.environmentId);
  const project = state.projects.find((item) => item.id === chat.projectId);
  return (
    <aside
      id="chat-context"
      tabIndex={-1}
      className="context-panel"
      aria-label="当前 Chat 上下文"
    >
      <div className="panel-title">
        <strong>工作上下文</strong>
        <Button
          variant="icon-button"
          icon="x"
          aria-label="收起上下文"
          onClick={() =>
            dispatch({ type: "patch", patch: { panelOpen: false } })
          }
        />
      </div>
      <section className="panel-section">
        <div className="section-label">
          本次输入{" "}
          <Button
            variant="text-button"
            onClick={() =>
              dispatch({
                type: "patch",
                patch: { dialog: { kind: "inputs", id: chat.id } },
              })
            }
          >
            选择
          </Button>
        </div>
        <p className="helper">由你选择，不自动带入其他阶段讨论。</p>
        {inputs.length ? (
          inputs.map((material) => (
            <MaterialRow key={material!.id} material={material!} />
          ))
        ) : (
          <p className="empty-small">尚未选择输入物料。</p>
        )}
      </section>
      <section className="panel-section">
        <div className="section-label">
          Chat 物料{" "}
          <Button
            variant="icon-button"
            icon="plus"
            aria-label="添加 Chat 物料"
            onClick={() =>
              dispatch({
                type: "patch",
                patch: { dialog: { kind: "add-material", id: chat.id } },
              })
            }
          />
        </div>
        {materials.length ? (
          materials.map((material) => (
            <MaterialRow key={material.id} material={material} />
          ))
        ) : (
          <p className="empty-small">添加参考资料，或保存本次工作的成果。</p>
        )}
      </section>
      {work && (
        <section className="panel-section">
          <div className="section-label">阶段协作</div>
          <p className="collaboration-person">
            <Icon name="users" size={14} /> {work.split(" · ")[0]}
          </p>
          <p className="helper">{work.split(" · ").slice(1).join(" · ")}</p>
          <small className="helper">团队人员和软件均为示例</small>
        </section>
      )}
      {chat.stage === 2 && (
        <section className="panel-section">
          <div className="section-label">原型来源</div>
          <p className="helper">
            可交互原型 repo / folder 与 Figma Design 均可在 Project 同步中配置。
          </p>
          <Button
            onClick={() =>
              dispatch({
                type: "patch",
                patch: { view: "project-sync", panelOpen: false },
              })
            }
          >
            配置原型来源
          </Button>
        </section>
      )}
      <section className="panel-section">
        <div className="section-label">我的执行环境</div>
        <div className="environment">
          <Icon name="laptop" />
          <div>
            <strong>{env?.name}</strong>
            <small>
              {env?.connected ? "演示已连接" : "未连接"} ·{" "}
              {state.providers.find((item) => item.id === chat.providerId)
                ?.name || "未选 Provider"}
            </small>
          </div>
          <span className={env?.connected ? "online" : "offline"} />
        </div>
        <p className="helper">
          {project?.repo?.remote || "本阶段可选关联仓库。"}
        </p>
      </section>
      <section className="panel-section">
        <div className="section-label">阶段成果</div>
        <p className="helper">确认后发布，供团队按需引用。</p>
        <Button
          className="full"
          icon="share"
          onClick={() =>
            dispatch({
              type: "patch",
              patch: { dialog: { kind: "publish", id: chat.id } },
            })
          }
        >
          发布成果 / 交接
        </Button>
      </section>
      <div className="panel-tip">
        <Icon name="info" />
        <p>阶段独立推进。这里的工作不会等待项目的其他阶段全部完成。</p>
      </div>
    </aside>
  );
}

function MaterialRow({
  material,
}: {
  material: NonNullable<
    ReturnType<typeof useApp>["state"]["materials"][number]
  >;
}) {
  const { dispatch } = useApp();
  const icon =
    material.type === "Figma"
      ? "grid"
      : material.type === "Git Repo"
        ? "branch"
        : "file";
  return (
    <button
      className="material-row"
      onClick={() =>
        dispatch({
          type: "patch",
          patch: { dialog: { kind: "material-detail", id: material.id } },
        })
      }
    >
      <span
        className={`file-symbol ${material.type === "Figma" ? "purple" : ""}`}
      >
        <Icon name={icon} />
      </span>
      <span>
        <strong>{material.name}</strong>
        <small>
          {material.version} · {material.status}
        </small>
      </span>
      <Icon name="chevron" size={13} />
    </button>
  );
}

export function ToolPanel({
  tool,
  chat,
  session,
  updateSession,
  toast,
}: {
  tool: Exclude<Tool, "context">;
  chat: Chat;
  session: AuxiliarySession;
  updateSession: (patch: Partial<AuxiliarySession>) => void;
  toast: (message: string) => void;
}) {
  const { state, dispatch } = useApp();
  const environment = state.environments.find(
    (item) => item.id === chat.environmentId,
  );
  const [file, setFile] = useState(session.file);
  const close = () => dispatch({ type: "patch", patch: { panelOpen: false } });

  if (tool === "browser") {
    const granted = chat.browserGranted;
    function check(event: FormEvent) {
      event.preventDefault();
      if (!environment?.connected) {
        toast("请先连接执行环境。");
        return;
      }
      if (!granted) {
        toast("先授权当前 Chat 控制 BrowserUse。");
        return;
      }
      dispatch({
        type: "update-chat",
        id: chat.id,
        patch: { browserChecked: true },
      });
      toast("已演示检查浏览器页面；未访问真实网站。");
    }
    return (
      <aside className="browser-panel" aria-label="Browser 与 BrowserUse">
        <PanelHeading title="Browser" close={close} />
        <div className="browser-tabs" role="group" aria-label="浏览器功能">
          <Button
            className={chat.browserMode === "browse" ? "selected" : ""}
            aria-pressed={chat.browserMode === "browse"}
            onClick={() =>
              dispatch({
                type: "update-chat",
                id: chat.id,
                patch: { browserMode: "browse" },
              })
            }
          >
            浏览器
          </Button>
          <Button
            className={chat.browserMode === "use" ? "selected" : ""}
            aria-pressed={chat.browserMode === "use"}
            onClick={() =>
              dispatch({
                type: "update-chat",
                id: chat.id,
                patch: { browserMode: "use" },
              })
            }
          >
            BrowserUse
          </Button>
        </div>
        <p className="helper browser-env">
          <Icon name="laptop" size={13} /> {environment?.name} · 页面为示例
        </p>
        <form
          className="browser-address"
          onSubmit={(event) => {
            event.preventDefault();
            dispatch({
              type: "update-chat",
              id: chat.id,
              patch: {
                browserUrl: (
                  new FormData(event.currentTarget).get("url") as string
                ).trim(),
                browserChecked: false,
                browserGranted: false,
              },
            });
          }}
        >
          <label className="sr-only" htmlFor="browser-url">
            浏览器地址
          </label>
          <input
            id="browser-url"
            type="url"
            name="url"
            value={chat.browserUrl}
            onChange={(event) =>
              dispatch({
                type: "update-chat",
                id: chat.id,
                patch: {
                  browserUrl: event.target.value,
                  browserChecked: false,
                  browserGranted: false,
                },
              })
            }
            required
          />
          <button className="btn icon-button" aria-label="转到地址">
            <Icon name="arrow" />
          </button>
        </form>
        <div className="simulated-web">
          <div className="simulated-web-nav">
            <strong>GeoPlatform</strong>
            <span>DEMO PAGE</span>
          </div>
          <div className="simulated-web-body">
            <span className="file-symbol">
              <Icon name="grid" size={22} />
            </span>
            <h2>发布地图服务</h2>
            <p>用于讨论浏览器与 Agent 协同操作的页面。</p>
            <div className="simulated-field">
              服务名称 <strong>City basemap</strong>
            </div>
            <div className="simulated-field">
              发布状态{" "}
              <Badge>
                {chat.browserChecked ? "检查通过（演示）" : "待发布"}
              </Badge>
            </div>
            <Button
              variant="primary full"
              onClick={() => {
                if (!granted) toast("先授权当前 Chat 的 BrowserUse。");
                else {
                  dispatch({
                    type: "update-chat",
                    id: chat.id,
                    patch: { browserChecked: true },
                  });
                  toast("已演示发布操作。");
                }
              }}
            >
              演示发布
            </Button>
          </div>
        </div>
        <div className="browser-use-section">
          <div className="row-between">
            <strong>
              {chat.browserMode === "use" ? "BrowserUse 控制" : "浏览器会话"}
            </strong>
            <Badge tone={granted ? "green" : ""}>
              {granted ? "Agent 可控制（演示）" : "由你控制"}
            </Badge>
          </div>
          <p className="helper">
            授权仅限当前 Chat；切换环境或地址后重新确认。
          </p>
          <div className="row browser-actions">
            <Button
              variant={granted ? "" : "primary"}
              onClick={() => {
                dispatch({
                  type: "update-chat",
                  id: chat.id,
                  patch: { browserGranted: !granted, browserChecked: false },
                });
                toast(
                  granted
                    ? "已收回控制权。"
                    : "已授权当前 Chat 控制 BrowserUse（演示）。",
                );
              }}
            >
              {granted ? "收回控制权" : "授权 BrowserUse"}
            </Button>
            <Button disabled={!granted} onClick={check}>
              演示检查页面
            </Button>
          </div>
          <p className="helper">此处不加载真实网站，也不操作你的浏览器。</p>
          {chat.browserChecked && (
            <div className="browser-log">
              <Icon name="check" />
              演示检查：已识别表单、状态与发布按钮。结果已返回当前 Chat。
            </div>
          )}
        </div>
      </aside>
    );
  }
  if (tool === "files") {
    const files = [
      "README.md",
      "src/retry.ts",
      "tests/retry.test.ts",
      `${state.projects.find((item) => item.id === chat.projectId)?.repo?.root || "docs/agentic"}/notes.md`,
    ];
    const content =
      file === "src/retry.ts"
        ? "// 示例文件 · 未读取真实仓库\nexport async function retry(operation) {\n  return operation();\n}"
        : file === "tests/retry.test.ts"
          ? "// 示例测试文件\n// 覆盖超时、502 与响应丢失。"
          : `# ${file}\n\n这是用于讨论 Files 侧栏的示例内容。\n实际文件由当前执行环境提供。`;
    return (
      <aside className="context-panel auxiliary-panel" aria-label="Files 侧栏">
        <PanelHeading title="Files" close={close} />
        <p className="helper">
          <Icon
            name={environment?.type === "ssh" ? "terminal" : "laptop"}
            size={13}
          />{" "}
          {environment?.name} · <Badge>演示</Badge>
        </p>
        <p className="tool-directory">
          <code>
            {environment?.type === "local"
              ? state.projects.find((item) => item.id === chat.projectId)
                  ?.localPath || "本机工作目录（演示）"
              : "所选远程环境工作目录（演示）"}
          </code>
        </p>
        <div className="file-explorer" role="group" aria-label="工作目录文件">
          {files.map((path) => (
            <button
              key={path}
              className={`file-explorer-row ${file === path ? "selected" : ""}`}
              aria-pressed={file === path}
              onClick={() => {
                setFile(path);
                updateSession({ file: path });
              }}
            >
              <Icon name="file" size={14} />
              {path}
            </button>
          ))}
        </div>
        <div className="file-preview">
          <h3>{file}</h3>
          <pre>{content}</pre>
        </div>
        <p className="helper">
          仅展示示例文件。查看文件不会自动带入 Chat，也不改变物料归属。
        </p>
      </aside>
    );
  }
  if (tool === "terminal") {
    const run = (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!environment?.connected || chat.archived) {
        toast("请恢复 Chat 并连接执行环境。");
        return;
      }
      const command = session.draft.trim();
      if (!command) return;
      const outputs: Record<string, string> = {
        pwd:
          environment.type === "local"
            ? "~/work/service-api"
            : "~/work/remote-project",
        ls: "README.md  docs/  src/  tests/",
        "git status":
          "On branch feature/retry\nChanges not staged for commit:\n  modified: src/retry.ts\n\n演示输出；未检查实际仓库。",
      };
      updateSession({
        commands: [
          ...session.commands,
          {
            command,
            output:
              outputs[command] ||
              "原型未执行此命令。可尝试 pwd、ls 或 git status。",
          },
        ],
        draft: "",
      });
    };
    return (
      <aside
        className="context-panel auxiliary-panel"
        aria-label="Terminal 侧栏"
      >
        <PanelHeading title="Terminal" close={close} />
        <p className="helper">
          <Icon
            name={environment?.type === "ssh" ? "terminal" : "laptop"}
            size={13}
          />{" "}
          {environment?.name} · <Badge>演示</Badge>
        </p>
        <p className="tool-directory">
          <code>
            {environment?.type === "local"
              ? state.projects.find((item) => item.id === chat.projectId)
                  ?.localPath || "本机工作目录（演示）"
              : "所选远程环境工作目录（演示）"}
          </code>
        </p>
        <div
          className="terminal-output"
          role="log"
          aria-label="终端输出"
          aria-live="polite"
        >
          <p className="terminal-intro">
            命令与输出均为模拟，不运行本机 Shell。
          </p>
          {session.commands.map((entry, index) => (
            <div key={`${index}-${entry.command}`}>
              <strong>$ {entry.command}</strong>
              <pre>{entry.output}</pre>
            </div>
          ))}
        </div>
        <form className="terminal-command" onSubmit={run}>
          <label className="field">
            命令
            <input
              value={session.draft}
              onChange={(event) => updateSession({ draft: event.target.value })}
              autoComplete="off"
              spellCheck={false}
              placeholder="pwd / ls / git status"
              disabled={chat.archived || !environment?.connected}
              required
            />
          </label>
          <Button disabled={chat.archived || !environment?.connected}>
            运行（演示）
          </Button>
        </form>
        <p className="helper">切换 Chat 或执行环境时，终端记录分别保留。</p>
      </aside>
    );
  }
  return <DevicesPanel chat={chat} close={close} toast={toast} />;
}

function PanelHeading({ title, close }: { title: string; close: () => void }) {
  return (
    <div className="panel-title">
      <strong>{title}</strong>
      <Button
        variant="icon-button"
        icon="x"
        aria-label={`关闭 ${title}`}
        onClick={close}
      />
    </div>
  );
}

function DevicesPanel({
  chat,
  close,
  toast,
}: {
  chat: Chat;
  close: () => void;
  toast: (message: string) => void;
}) {
  const { state, dispatch } = useApp();
  const [selectedId, setSelectedId] = useState(chat.deviceId || "browser-demo");
  const device = state.devices.find((item) => item.id === selectedId);
  const environment =
    device &&
    state.environments.find((item) => item.id === device.environmentId);
  const key = device ? suiteKey(device) : "";
  const profileName: Record<Device["profile"], string> = {
    browser: "Browser · Playwright",
    android: "Mobile · Android",
    ios: "Mobile · iOS",
    electron: "Desktop · Electron",
    windows: "Desktop · Windows Native",
    macos: "Desktop · macOS Native",
  };
  const suite = state.testSuites[key];
  const issue = deviceControlIssue(state, chat, device);
  const suiteSetupIssue = device ? suiteIssue(state, device) : "";
  const setDevice = (patch: Partial<Device>) =>
    device && dispatch({ type: "update-device", id: device.id, patch });
  return (
    <aside className="context-panel auxiliary-panel" aria-label="Devices 侧栏">
      <PanelHeading title="Devices" close={close} />
      <p className="helper">让当前 Agent 在所选目标上参与多平台 E2E 测试。</p>
      <label className="field">
        测试目标
        <select
          value={selectedId}
          onChange={(event) => {
            const previous = state.devices.find(
              (item) => item.id === chat.deviceId,
            );
            if (previous?.leasedBy === chat.id) {
              dispatch({
                type: "update-device",
                id: previous.id,
                patch: { leasedBy: undefined },
              });
            }
            setSelectedId(event.target.value);
            dispatch({
              type: "update-chat",
              id: chat.id,
              patch: { deviceId: event.target.value, deviceGranted: false },
            });
          }}
        >
          {state.devices.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      {device && (
        <>
          <div className="device-summary">
            <strong>{profileName[device.profile]}</strong>
            <p>
              {environment?.name} · {environment?.hostOs}
            </p>
            <small>{device.target}</small>
          </div>
          <div className="settings-card">
            <div className="row-between">
              <strong>测试套件</strong>
              <Badge tone={suite?.installed ? "green" : "amber"}>
                {suite?.installed ? "已安装（演示）" : "未安装"}
              </Badge>
            </div>
            <p className="helper">按环境和平台配置。安装操作只更新演示状态。</p>
            {suite?.installed ? (
              <Button
                onClick={() =>
                  dispatch({
                    type: "patch",
                    patch: {
                      testSuites: {
                        ...state.testSuites,
                        [key]: { installed: false },
                      },
                    },
                  })
                }
              >
                卸载（演示）
              </Button>
            ) : (
              <Button
                variant="primary"
                disabled={!!suiteSetupIssue}
                onClick={() => {
                  dispatch({
                    type: "patch",
                    patch: {
                      testSuites: {
                        ...state.testSuites,
                        [key]: { installed: true },
                      },
                    },
                  });
                  toast("已模拟安装测试套件。");
                }}
              >
                安装套件
              </Button>
            )}
          </div>
          <div className="row">
            <Button
              onClick={() => {
                setDevice({ running: !device.running, leasedBy: undefined });
                dispatch({
                  type: "update-chat",
                  id: chat.id,
                  patch: { deviceGranted: false },
                });
              }}
            >
              {device.running ? "停止目标" : "启动目标"}
            </Button>
            <Button
              variant={chat.deviceGranted ? "" : "primary"}
              disabled={
                !chat.deviceGranted &&
                (!suite?.installed || !device.running || !environment?.connected)
              }
              onClick={() => {
                if (chat.deviceGranted) {
                  setDevice({ leasedBy: undefined });
                  dispatch({
                    type: "update-chat",
                    id: chat.id,
                    patch: { deviceGranted: false },
                  });
                  return;
                }
                const grantIssue = deviceControlIssue(state, chat, device);
                if (grantIssue) {
                  toast(grantIssue);
                  return;
                }
                setDevice({ leasedBy: chat.id });
                dispatch({
                  type: "update-chat",
                  id: chat.id,
                  patch: { deviceGranted: true, deviceId: device!.id },
                });
              }}
            >
              {chat.deviceGranted ? "收回授权" : "允许 Agent 控制"}
            </Button>
          </div>
          <Button
            className="full"
            variant="primary"
            disabled={!chat.deviceGranted || !!issue}
            onClick={() => {
              toast("已演示 E2E 测试；结果尚未保存。 ");
              dispatch({
                type: "patch",
                patch: { dialog: { kind: "test-result", id: device.id } },
              });
            }}
          >
            运行 Agent 测试（演示）
          </Button>
          <p className="helper">
            {issue || "授权范围限当前 Chat、环境与目标；不会操作真实设备。"}
          </p>
        </>
      )}
    </aside>
  );
}
