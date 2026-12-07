import { useMemo, useRef, useState, type FormEvent } from "react";
import { useApp } from "../../app/AppContext";
import {
  stageLabel,
  STAGES,
  type Chat,
  type Harness,
  type Material,
  type Provider,
  type Tool,
} from "../../app/model";
import { Avatar, Badge, Button } from "../../components/Controls";
import { Icon } from "../../components/Icon";
import { ContextPanel, ToolPanel, ToolRail } from "./ToolPanels";

const stageHints = [
  "明确问题、用户与行为边界",
  "验证主要交互与异常状态",
  "确认视觉、组件与响应式",
  "把已确认行为转成验收依据",
  "实现、审阅与集成交付",
  "验证真实路径，闭环产品缺陷",
];
const stageWork = [
  "文档、笔记、Git Repo · 产品合同与开放问题",
  "可交互原型 repo / folder、Figma Design · 状态验证记录",
  "Figma Design、组件库 · 已批准设计与交付说明",
  "合同、设计、原型引用 · 验收合同与覆盖记录",
  "Devtopia / GHES · git / gh · 开发计划、PR 与集成验证",
  "Browser / Mobile / Desktop · Devices · 平台 E2E 证据",
];

export function ChatPage() {
  const { state, dispatch } = useApp();
  const chat = state.chats.find((item) => item.id === state.activeChatId)!;
  const project = state.projects.find((item) => item.id === chat.projectId);
  const inputRef = useRef<HTMLInputElement>(null);
  const [sendError, setSendError] = useState("");
  const peers = state.chats.filter(
    (item) =>
      item.projectId === chat.projectId &&
      item.stage === chat.stage &&
      !item.archived,
  );
  const materials = useMemo(
    () => new Map(state.materials.map((item) => [item.id, item])),
    [state.materials],
  );
  const sessionKey = `${chat.id}:${chat.environmentId}`;
  const session = state.auxiliarySessions[sessionKey] || {
    file: "README.md",
    draft: "",
    commands: [],
  };
  const activeInputs = chat.inputs
    .map((id) => materials.get(id))
    .filter((item): item is Material => !!item);

  function patchChat(patch: Partial<Chat>) {
    dispatch({ type: "update-chat", id: chat.id, patch });
  }
  function releaseDeviceLease() {
    const device = state.devices.find((item) => item.id === chat.deviceId);
    if (device?.leasedBy === chat.id) {
      dispatch({
        type: "update-device",
        id: device.id,
        patch: { leasedBy: undefined },
      });
    }
  }
  function updateSession(patch: Partial<typeof session>) {
    dispatch({
      type: "patch",
      patch: {
        auxiliarySessions: {
          ...state.auxiliarySessions,
          [sessionKey]: { ...session, ...patch },
        },
      },
    });
  }
  function toast(text: string) {
    dispatch({ type: "patch", patch: { toast: text } });
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const env = state.environments.find(
      (item) => item.id === chat.environmentId,
    );
    const provider = state.providers.find(
      (item) => item.id === chat.providerId,
    );
    const issue = chat.archived
      ? "此 Chat 已归档，请先恢复。"
      : !env?.connected
        ? "所选环境未连接，请先到 Settings → 连接环境中连接。"
        : !provider?.enabled || provider.environmentId !== chat.environmentId
          ? "请为当前环境选择可用的 Provider。"
          : "";
    if (issue) {
      setSendError(issue);
      return;
    }
    const text = chat.draft.trim();
    if (!text) return;
    const now = new Date().toISOString();
    const agentText = `这是 ${chat.harness} 的演示回复。\n\n我会围绕“${text}”继续${chat.stage ? STAGES[chat.stage - 1] : "当前"}工作，使用你选定的 ${chat.inputs.length} 项输入。你可以先检查依据，再通过右侧发布成果或请求其他阶段接手。\n\n尚未调用真实 Harness，也未修改仓库或外部物料。`;
    patchChat({
      messages: [
        ...chat.messages,
        { id: crypto.randomUUID(), role: "user", text, createdAt: now },
        {
          id: crypto.randomUUID(),
          role: "agent",
          text: agentText,
          harness: chat.harness,
          createdAt: now,
        },
      ],
      draft: "",
    });
    setSendError("");
  }
  function addAttachment(files: FileList | null) {
    if (!files?.length) return;
    const added = Array.from(files).map(
      (file) =>
        ({
          id: crypto.randomUUID(),
          name: file.name,
          type: (file.type.startsWith("image/")
            ? "图片"
            : "文件") as Material["type"],
          version: "本机附件",
          owner: "Yawei",
          projectId: chat.projectId,
          stage: 0 as const,
          chatIds: [chat.id],
          status: "仅当前 Chat",
          description: `${file.size} bytes · ${file.type || "未知类型"}。原型未读取文件内容。`,
          source: "本机选择 · 仅保存附件信息（演示）",
        }) satisfies Material,
    );
    dispatch({
      type: "patch",
      patch: { materials: [...added, ...state.materials] },
    });
    patchChat({ inputs: [...chat.inputs, ...added.map((item) => item.id)] });
    toast("已添加附件信息；原型未读取或上传文件。");
    if (inputRef.current) inputRef.current.value = "";
  }
  const openedTool: Tool | null = state.panelOpen ? state.activeTool : null;

  return (
    <div
      className={`chat-workspace ${openedTool ? "with-panel" : ""} ${openedTool === "browser" ? "with-browser" : ""}`}
    >
      <section className="conversation">
        <div className="stage-heading">
          <div>
            <div className="eyebrow">
              {chat.projectId
                ? `${chat.stage ? `PHASE ${String(chat.stage).padStart(2, "0")}` : "PROJECT CHAT"} / ${project?.name.toUpperCase()}`
                : "PERSONAL CHAT"}
            </div>
            <h1>
              {chat.projectId
                ? chat.stage
                  ? STAGES[chat.stage - 1]
                  : "项目对话"
                : "我的独立 Chat"}
            </h1>
            <p>
              {chat.stage ? stageHints[chat.stage - 1] : "自由探索，随时开始。"}
            </p>
          </div>
        </div>
        {peers.length > 0 && (
          <div className="chat-tabs" aria-label="本阶段对话">
            {peers.map((peer) => (
              <button
                key={peer.id}
                className={peer.id === chat.id ? "active" : ""}
                onClick={() =>
                  dispatch({ type: "patch", patch: { activeChatId: peer.id } })
                }
              >
                <Icon name={peer.shared ? "users" : "lock"} size={13} />
                {peer.title}
              </button>
            ))}
          </div>
        )}
        <div className="chat-title">
          <div>
            <h2>{chat.title}</h2>
            <span>
              <Icon name={chat.shared ? "users" : "lock"} size={12} />{" "}
              {chat.shared ? "已导出快照 · 新消息仅本机" : "本机私有 Chat"}
            </span>
          </div>
          <div className="row">
            <Button
              variant="icon-button"
              icon="archive"
              aria-label={chat.archived ? "恢复 Chat" : "归档 Chat"}
              onClick={() => {
                releaseDeviceLease();
                patchChat({
                  archived: !chat.archived,
                  browserGranted: false,
                  deviceGranted: false,
                });
                toast(chat.archived ? "已恢复 Chat" : "已归档 Chat");
              }}
            />
            <Button
              icon="share"
              onClick={() =>
                dispatch({
                  type: "patch",
                  patch: { dialog: { kind: "share-chat", id: chat.id } },
                })
              }
            >
              快照
            </Button>
          </div>
        </div>
        <div className="messages" aria-live="polite">
          {chat.messages.length ? (
            chat.messages.map((message) => (
              <article
                className={`message ${message.role === "agent" ? "agent-message" : "user-message"}`}
                key={message.id}
              >
                {message.role === "agent" ? (
                  <span className="agent-symbol">✦</span>
                ) : (
                  <Avatar />
                )}
                <div className="message-body">
                  <div className="message-author">
                    {message.role === "agent"
                      ? message.harness || chat.harness
                      : "Yawei Wang"}
                    <span>
                      {message.role === "agent" ? "由 Yawei 发起" : "你"} · 刚刚
                    </span>
                  </div>
                  <div className="message-text">{message.text}</div>
                  {message.result && (
                    <div className="result-card">
                      <strong>{message.result.title}</strong>
                      <p>{message.result.summary}</p>
                      {message.result.materialId && (
                        <Badge tone="green">已保存成果物料</Badge>
                      )}
                    </div>
                  )}
                </div>
              </article>
            ))
          ) : (
            <div className="empty-chat">
              <span>✦</span>
              <h2>
                从这里开始{chat.stage ? STAGES[chat.stage - 1] : "新的思考"}
              </h2>
              <p>先选择需要的物料，再让你的 Agent 帮你推进工作。</p>
              <Button
                onClick={() =>
                  dispatch({
                    type: "patch",
                    patch: { dialog: { kind: "inputs", id: chat.id } },
                  })
                }
              >
                选择输入物料
              </Button>
            </div>
          )}
        </div>
        <div className="compose-wrap">
          {chat.archived ? (
            <div className="archived-banner">
              <Icon name="archive" />
              <div>
                <strong>此 Chat 已归档</strong>
                <p>历史与物料已保留。恢复后可继续对话。</p>
              </div>
              <Button
                variant="primary"
                onClick={() => patchChat({ archived: false })}
              >
                恢复 Chat
              </Button>
            </div>
          ) : (
            <>
              <div className="context-summary">
                <Icon name="file" size={13} />
                <button
                  onClick={() =>
                    dispatch({
                      type: "patch",
                      patch: { dialog: { kind: "inputs", id: chat.id } },
                    })
                  }
                >
                  {chat.inputs.length} 项已选输入
                </button>
                <span>·</span>
                <span>
                  {chat.projectId
                    ? stageLabel(chat.stage)
                    : "物料仅属于此 Chat"}
                </span>
                {chat.planApproved && <Badge tone="green">计划已确认</Badge>}
              </div>
              <form className="composer" onSubmit={submit}>
                <label className="sr-only" htmlFor="prompt">
                  发送给 Agent 的消息
                </label>
                <textarea
                  id="prompt"
                  rows={2}
                  placeholder={
                    chat.stage === 5
                      ? "描述下一步实现，或请 Agent 审阅计划…"
                      : "和你的 Agent 一起推进这项工作…"
                  }
                  value={chat.draft}
                  onChange={(event) => patchChat({ draft: event.target.value })}
                  required
                />
                {!!activeInputs.filter(
                  (item) => item.type === "文件" || item.type === "图片",
                ).length && (
                  <div className="attachment-chips">
                    {activeInputs
                      .filter(
                        (item) => item.type === "文件" || item.type === "图片",
                      )
                      .map((item) => (
                        <span key={item.id}>
                          <Icon name="file" size={12} />
                          {item.name}
                          <Button
                            variant="icon-button"
                            icon="x"
                            aria-label={`从输入移除 ${item.name}`}
                            onClick={() =>
                              patchChat({
                                inputs: chat.inputs.filter(
                                  (id) => id !== item.id,
                                ),
                              })
                            }
                          />
                        </span>
                      ))}
                  </div>
                )}
                <div className="composer-controls">
                  <div className="row">
                    <HarnessSelect
                      chat={chat}
                      onChange={(harness) => {
                        const provider = state.providers.find(
                          (item) =>
                            item.environmentId === chat.environmentId &&
                            item.harness === harness &&
                            item.enabled,
                        );
                        releaseDeviceLease();
                        patchChat({
                          harness,
                          providerId: provider?.id || "",
                          browserGranted: false,
                          browserChecked: false,
                          deviceGranted: false,
                        });
                      }}
                    />
                    <EnvironmentSelect
                      chat={chat}
                      onChange={(environmentId) => {
                        releaseDeviceLease();
                        const provider = state.providers.find(
                          (item) =>
                            item.environmentId === environmentId &&
                            item.enabled,
                        );
                        patchChat({
                          environmentId,
                          providerId: provider?.id || "",
                          harness: provider?.harness || chat.harness,
                          browserGranted: false,
                          deviceGranted: false,
                        });
                      }}
                    />
                    <ProviderSelect
                      chat={chat}
                      onChange={(provider) => {
                        releaseDeviceLease();
                        patchChat({
                          providerId: provider.id,
                          harness: provider.harness,
                          browserGranted: false,
                          browserChecked: false,
                          deviceGranted: false,
                        });
                      }}
                    />
                  </div>
                  <div className="row">
                    <input
                      ref={inputRef}
                      type="file"
                      multiple
                      hidden
                      onChange={(event) => addAttachment(event.target.files)}
                    />
                    <Button
                      variant="icon-button"
                      icon="plus"
                      aria-label="添加文件或图片"
                      onClick={() => inputRef.current?.click()}
                    />
                    <button
                      className="send"
                      aria-label="发送消息"
                      type="submit"
                    >
                      <Icon name="arrow" />
                    </button>
                  </div>
                </div>
              </form>
              <p className="compose-note">
                {sendError ||
                  "使用你自己的 Harness 配置 · 所有回复与操作均为原型模拟"}
              </p>
            </>
          )}
        </div>
      </section>
      {openedTool &&
        (openedTool === "context" ? (
          <ContextPanel chat={chat} work={stageWork[chat.stage - 1]} />
        ) : (
          <ToolPanel
            tool={openedTool}
            chat={chat}
            session={session}
            updateSession={updateSession}
            toast={toast}
          />
        ))}
      <ToolRail />
    </div>
  );
}

function HarnessSelect({
  chat,
  onChange,
}: {
  chat: Chat;
  onChange: (value: Harness) => void;
}) {
  return (
    <label className="harness-picker">
      <span className="sr-only">Harness</span>
      <select
        aria-label="Harness"
        value={chat.harness}
        onChange={(event) => onChange(event.target.value as Harness)}
      >
        {(["Codex", "Claude", "Copilot"] as Harness[]).map((value) => (
          <option key={value}>{value}</option>
        ))}
      </select>
    </label>
  );
}
function EnvironmentSelect({
  chat,
  onChange,
}: {
  chat: Chat;
  onChange: (value: string) => void;
}) {
  const { state } = useApp();
  return (
    <label className="environment-picker">
      <span className="sr-only">执行环境</span>
      <select
        aria-label="执行环境"
        value={chat.environmentId}
        onChange={(event) => onChange(event.target.value)}
      >
        {state.environments.map((environment) => (
          <option key={environment.id} value={environment.id}>
            {environment.name}
            {environment.connected ? "" : " · 离线"}
          </option>
        ))}
      </select>
    </label>
  );
}
function ProviderSelect({
  chat,
  onChange,
}: {
  chat: Chat;
  onChange: (provider: Provider) => void;
}) {
  const { state } = useApp();
  const options = state.providers.filter(
    (provider) =>
      provider.environmentId === chat.environmentId && provider.enabled,
  );
  return (
    <label className="environment-picker">
      <span className="sr-only">Provider</span>
      <select
        aria-label="Provider"
        value={chat.providerId}
        onChange={(event) => {
          const provider = options.find(
            (item) => item.id === event.target.value,
          );
          if (provider) onChange(provider);
        }}
      >
        <option value="">选择 Provider</option>
        {options.map((provider) => (
          <option key={provider.id} value={provider.id}>
            {provider.name}
          </option>
        ))}
      </select>
    </label>
  );
}
