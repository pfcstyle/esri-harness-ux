import { useApp } from "../../app/AppContext";
import { SETTINGS_LINKS } from "../../layout/Sidebar";
import type { View } from "../../app/model";
import { Badge, Button, EmptyState } from "../../components/Controls";
import { Icon } from "../../components/Icon";
import { suiteIssue, suiteKey } from "../devices/devicePolicy";

export function SettingsPage({ section }: { section: View }) {
  const { dispatch } = useApp();
  return (
    <div className="settings-shell">
      <nav className="settings-navigation" aria-label="Settings 分类">
        <h2>Settings</h2>
        {SETTINGS_LINKS.map((item) => (
          <button
            key={item.view}
            aria-current={section === item.view ? "page" : undefined}
            onClick={() =>
              dispatch({
                type: "patch",
                patch: { view: item.view, settingsSection: item.view },
              })
            }
          >
            <Icon name={item.icon} size={15} />
            {item.label}
          </button>
        ))}
      </nav>
      <div className="settings-content">
        {section === "providers" && <ProvidersPage />}
        {section === "environments" && <EnvironmentsPage />}
        {section === "schedules" && <SchedulesPage />}
        {section === "browser-settings" && <BrowserSettingsPage />}
        {section === "runner-settings" && <RunnerSettingsPage />}
        {section === "devices" && <DeviceSettingsPage />}
        {section === "archived" && <ArchivedPage />}
      </div>
    </div>
  );
}

function ProvidersPage() {
  const { state, dispatch } = useApp();
  return (
    <section className="page">
      <div className="page-heading row-between">
        <div>
          <div className="eyebrow">AGENT PROVIDERS</div>
          <h1>Providers</h1>
          <p>
            每位成员分别登录或配置 Copilot、Codex 与 Claude；此处只登记本机
            Harness。
          </p>
        </div>
        <Button
          variant="primary"
          icon="plus"
          onClick={() =>
            dispatch({
              type: "patch",
              patch: { dialog: { kind: "provider-edit" } },
            })
          }
        >
          添加 Provider
        </Button>
      </div>
      {state.providers.map((provider) => (
        <article className="settings-card provider-card" key={provider.id}>
          <div className="provider-icon">
            <Icon name="bot" />
          </div>
          <div className="provider-info">
            <div className="row-between">
              <h2>{provider.name}</h2>
              <Badge tone={provider.enabled ? "green" : "amber"}>
                {provider.enabled ? "已启用" : "已停用"}
              </Badge>
            </div>
            <p>
              {provider.harness} · {provider.model}
            </p>
            <small>
              {
                state.environments.find(
                  (env) => env.id === provider.environmentId,
                )?.name
              }
            </small>
          </div>
          <div className="row">
            <Button
              onClick={() =>
                dispatch({
                  type: "patch",
                  patch: { dialog: { kind: "provider-edit", id: provider.id } },
                })
              }
            >
              编辑
            </Button>
            <Button
              onClick={() =>
                dispatch({
                  type: "update-provider",
                  id: provider.id,
                  patch: { enabled: !provider.enabled },
                })
              }
            >
              {provider.enabled ? "停用" : "启用"}
            </Button>
          </div>
        </article>
      ))}
      <div className="settings-card">
        <h2>登录与凭据</h2>
        <p className="helper">
          软件不保存 Harness 账号、API Key
          或模型凭据。请在对应环境手动登录，Provider 仅用于选择已配置的
          Harness。
        </p>
      </div>
    </section>
  );
}

function EnvironmentsPage() {
  const { state, dispatch } = useApp();
  return (
    <section className="page">
      <div className="page-heading row-between">
        <div>
          <div className="eyebrow">EXECUTION ENVIRONMENTS</div>
          <h1>连接环境</h1>
          <p>管理本机、公司网络设备和 SSH 开发机。连接信息为本地演示配置。</p>
        </div>
        <Button
          variant="primary"
          icon="plus"
          onClick={() =>
            dispatch({
              type: "patch",
              patch: { dialog: { kind: "environment-edit" } },
            })
          }
        >
          添加环境
        </Button>
      </div>
      {state.environments.map((environment) => (
        <article
          className="settings-card environment-card"
          key={environment.id}
        >
          <div className="environment-icon">
            <Icon
              name={
                environment.type === "ssh"
                  ? "terminal"
                  : environment.type === "lan"
                    ? "network"
                    : "laptop"
              }
            />
          </div>
          <div className="environment-info">
            <div className="row-between">
              <h2>{environment.name}</h2>
              <Badge tone={environment.connected ? "green" : "amber"}>
                {environment.connected ? "已连接" : "未连接"}
              </Badge>
            </div>
            <p>
              {environment.address} · {environment.hostOs}
            </p>
            {environment.type === "ssh" && (
              <small>
                {environment.user}@{environment.address}:{environment.port} ·{" "}
                {environment.identity}
              </small>
            )}
          </div>
          <div className="row">
            {environment.type !== "local" && (
              <Button
                onClick={() =>
                  dispatch({
                    type: "update-environment",
                    id: environment.id,
                    patch: { connected: !environment.connected },
                  })
                }
              >
                {environment.connected ? "断开" : "连接（演示）"}
              </Button>
            )}
            {environment.type !== "local" && (
              <Button
                onClick={() =>
                  dispatch({
                    type: "patch",
                    patch: {
                      dialog: { kind: "environment-edit", id: environment.id },
                    },
                  })
                }
              >
                编辑
              </Button>
            )}
          </div>
        </article>
      ))}
      <div className="settings-card">
        <h2>连接安全</h2>
        <p className="helper">
          公司网络、VPN 和 SSH
          的访问控制由企业基础设施管理。此原型不监听端口、不建立隧道，也不读取密钥。
        </p>
      </div>
    </section>
  );
}

function SchedulesPage() {
  const { state, dispatch } = useApp();
  return (
    <section className="page">
      <div className="page-heading row-between">
        <div>
          <div className="eyebrow">SCHEDULED TASKS</div>
          <h1>定时任务</h1>
          <p>
            任务独立于来源 Chat；演示运行会创建新的私有
            Chat，不会运行真实后台调度。
          </p>
        </div>
        <Button
          variant="primary"
          icon="plus"
          onClick={() =>
            dispatch({
              type: "patch",
              patch: { dialog: { kind: "schedule-edit" } },
            })
          }
        >
          新建任务
        </Button>
      </div>
      {state.schedules.map((task) => (
        <article className="settings-card schedule-card" key={task.id}>
          <div className="row-between">
            <div>
              <h2>{task.name}</h2>
              <p>{task.prompt}</p>
            </div>
            <Badge tone={task.enabled ? "green" : "amber"}>
              {task.enabled ? "已启用" : "已暂停"}
            </Badge>
          </div>
          <p className="helper">
            {
              state.environments.find((item) => item.id === task.environmentId)
                ?.name
            }{" "}
            ·{" "}
            {state.providers.find((item) => item.id === task.providerId)?.name}{" "}
            · {task.cadence} {task.time}
          </p>
          <div className="card-actions">
            <Button
              onClick={() =>
                dispatch({
                  type: "patch",
                  patch: { dialog: { kind: "schedule-edit", id: task.id } },
                })
              }
            >
              编辑
            </Button>
            <Button
              onClick={() =>
                dispatch({
                  type: "update-schedule",
                  id: task.id,
                  patch: { enabled: !task.enabled },
                })
              }
            >
              {task.enabled ? "暂停" : "启用"}
            </Button>
            <Button
              variant="primary"
              onClick={() =>
                dispatch({
                  type: "patch",
                  patch: { dialog: { kind: "run-schedule", id: task.id } },
                })
              }
            >
              手动运行（演示）
            </Button>
            <Button
              onClick={() =>
                dispatch({
                  type: "patch",
                  patch: {
                    schedules: state.schedules.filter(
                      (item) => item.id !== task.id,
                    ),
                  },
                })
              }
            >
              删除
            </Button>
          </div>
        </article>
      ))}
      {!state.schedules.length && (
        <EmptyState
          title="还没有定时任务"
          description="按需配置运行频率、环境、Provider 和输入物料。"
        />
      )}
    </section>
  );
}

function BrowserSettingsPage() {
  const { state, dispatch } = useApp();
  const chats = state.chats.filter((chat) => !chat.archived);
  return (
    <section className="page">
      <div className="page-heading">
        <div className="eyebrow">BROWSER & BROWSERUSE</div>
        <h1>Browser</h1>
        <p>每个 Chat 使用其执行环境中的浏览器。授权和检查范围限于当前 Chat。</p>
      </div>
      {chats.map((chat) => (
        <article className="settings-card browser-setting-row" key={chat.id}>
          <div>
            <h2>{chat.title}</h2>
            <p>
              {
                state.environments.find(
                  (item) => item.id === chat.environmentId,
                )?.name
              }{" "}
              · {chat.browserUrl || "尚未设置地址"}
            </p>
          </div>
          <Badge tone={chat.browserGranted ? "green" : ""}>
            {chat.browserGranted ? "已授权演示控制" : "由用户控制"}
          </Badge>
          <Button
            onClick={() =>
              dispatch({
                type: "patch",
                patch: {
                  activeChatId: chat.id,
                  view: "chat",
                  panelOpen: true,
                  activeTool: "browser",
                },
              })
            }
          >
            打开 Chat Browser
          </Button>
        </article>
      ))}
    </section>
  );
}

function RunnerSettingsPage() {
  const { state, dispatch } = useApp();
  return (
    <section className="page">
      <div className="page-heading">
        <div className="eyebrow">LOCAL RUNNER</div>
        <h1>本机与休眠</h1>
        <p>按需阻止运行期间自动闲置休眠；不管理系统睡眠、关机或合盖策略。</p>
      </div>
      <article className="settings-card runner-card">
        <div className="runner-icon">
          <Icon name="moon" />
        </div>
        <div>
          <h2>运行期间阻止自动闲置休眠</h2>
          <p>仅表示产品偏好，当前原型不会更改操作系统电源状态。</p>
        </div>
        <label className="switch">
          <input
            type="checkbox"
            checked={state.keepAwake}
            onChange={(event) =>
              dispatch({
                type: "patch",
                patch: { keepAwake: event.target.checked },
              })
            }
          />
          <span aria-hidden="true" />
        </label>
      </article>
      <div className="settings-card">
        <p className="helper">
          公司托管 Runner Pool 属于后续阶段。个人开发机 Runner
          可在下一阶段讨论连续执行与断网恢复策略。
        </p>
      </div>
    </section>
  );
}

function DeviceSettingsPage() {
  const { state, dispatch } = useApp();
  const names = {
    browser: "Browser · Playwright",
    android: "Mobile · Android",
    ios: "Mobile · iOS",
    electron: "Desktop · Electron",
    windows: "Desktop · Windows Native",
    macos: "Desktop · macOS Native（适配待验证）",
  };
  return (
    <section className="page">
      <div className="page-heading row-between">
        <div>
          <div className="eyebrow">DEVICES & TEST SUITES</div>
          <h1>Devices</h1>
          <p>每个执行环境管理自己的设备目标和可选测试套件。</p>
        </div>
        <Button
          variant="primary"
          icon="plus"
          onClick={() =>
            dispatch({
              type: "patch",
              patch: { dialog: { kind: "device-edit" } },
            })
          }
        >
          添加测试目标
        </Button>
      </div>
      {state.devices.map((device) => {
        const env = state.environments.find(
          (item) => item.id === device.environmentId,
        );
        const key = suiteKey(device);
        const suite = state.testSuites[key];
        const setupIssue = suiteIssue(state, device);
        return (
          <article className="settings-card device-card" key={device.id}>
            <div className="device-icon">
              <Icon
                name={
                  device.profile === "browser"
                    ? "browser"
                    : device.profile === "android" || device.profile === "ios"
                      ? "phone"
                      : "laptop"
                }
              />
            </div>
            <div className="device-info">
              <div className="row-between">
                <h2>{device.name}</h2>
                <Badge tone={device.running ? "green" : "amber"}>
                  {device.running ? "运行中" : "已停止"}
                </Badge>
              </div>
              <p>
                {names[device.profile]} · {env?.name}
              </p>
              <small>{device.target}</small>
              <div className="suite-status">
                <Badge tone={suite?.installed ? "green" : "amber"}>
                  {suite?.installed
                    ? "测试套件已安装（演示）"
                    : "测试套件未安装"}
                </Badge>
                <span>Host OS: {env?.hostOs}</span>
              </div>
            </div>
            <div className="device-actions">
              <Button
                onClick={() =>
                  dispatch({
                    type: "patch",
                    patch: { dialog: { kind: "device-edit", id: device.id } },
                  })
                }
              >
                编辑
              </Button>
              <Button
                onClick={() => {
                  if (device.running) {
                    dispatch({
                      type: "patch",
                      patch: {
                        devices: state.devices.map((item) =>
                          item.id === device.id
                            ? { ...item, running: false, leasedBy: undefined }
                            : item,
                        ),
                        chats: state.chats.map((chat) =>
                          chat.deviceId === device.id
                            ? { ...chat, deviceGranted: false }
                            : chat,
                        ),
                      },
                    });
                  } else {
                    dispatch({
                      type: "update-device",
                      id: device.id,
                      patch: { running: true },
                    });
                  }
                }}
              >
                {device.running ? "停止" : "启动（演示）"}
              </Button>
              <Button
                disabled={!suite?.installed && !!setupIssue}
                onClick={() =>
                  dispatch({
                    type: "patch",
                    patch: {
                      testSuites: {
                        ...state.testSuites,
                        [key]: { installed: !suite?.installed },
                      },
                    },
                  })
                }
              >
                {suite?.installed
                  ? "卸载套件"
                  : setupIssue || "安装套件（演示）"}
              </Button>
            </div>
          </article>
        );
      })}
      <p className="helper">
        Android Emulator、iOS Simulator 和 Native Desktop
        驱动需按执行环境选择安装。真实设备发现与测试执行尚未接入。
      </p>
    </section>
  );
}

function ArchivedPage() {
  const { state, dispatch } = useApp();
  const archived = state.chats.filter((chat) => chat.archived);
  return (
    <section className="page">
      <div className="page-heading">
        <div className="eyebrow">SETTLED CHATS</div>
        <h1>已归档 Chat</h1>
        <p>历史与物料保留；恢复后可以继续对话。</p>
      </div>
      {archived.map((chat) => (
        <article className="settings-card archive-row" key={chat.id}>
          <div>
            <h2>{chat.title}</h2>
            <p>
              {chat.stage ? `阶段 ${chat.stage}` : "独立 Chat"} ·{" "}
              {chat.messages.length} 条消息
            </p>
          </div>
          <Button
            variant="primary"
            onClick={() => {
              dispatch({
                type: "update-chat",
                id: chat.id,
                patch: { archived: false },
              });
              dispatch({
                type: "patch",
                patch: { activeChatId: chat.id, view: "chat" },
              });
            }}
          >
            恢复 Chat
          </Button>
        </article>
      ))}
      {!archived.length && (
        <EmptyState
          title="暂无归档 Chat"
          description="归档的对话会保留在这里。"
        />
      )}
    </section>
  );
}
