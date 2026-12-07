import { useMemo, useState, type FormEvent } from "react";
import { useApp } from "../app/AppContext";
import {
  STAGES,
  type Chat,
  type Device,
  type Harness,
  type Material,
  type Project,
  type Schedule,
  type Stage,
} from "../app/model";
import { Badge, Field } from "./Controls";
import { Icon } from "./Icon";
import { Modal } from "./Modal";

export function DialogHost() {
  const { state, dispatch } = useApp();
  const dialog = state.dialog;
  if (!dialog) return null;
  const close = () => dispatch({ type: "patch", patch: { dialog: null } });
  switch (dialog.kind) {
    case "new-chat":
      return <NewChatDialog stage={Number(dialog.id) || 0} onClose={close} />;
    case "inputs":
      return (
        <InputsDialog
          chatId={dialog.id || state.activeChatId}
          onClose={close}
        />
      );
    case "add-material":
      return (
        <MaterialEditor
          chatId={dialog.id || state.activeChatId}
          onClose={close}
        />
      );
    case "material-detail":
      return <MaterialDetail id={dialog.id || ""} onClose={close} />;
    case "publish":
      return (
        <PublishDialog
          chatId={dialog.id || state.activeChatId}
          onClose={close}
        />
      );
    case "share-chat":
      return (
        <ShareDialog chatId={dialog.id || state.activeChatId} onClose={close} />
      );
    case "project-create":
      return <ProjectDialog onClose={close} />;
    case "project-edit":
      return (
        <ProjectDialog projectId={state.activeProjectId} onClose={close} />
      );
    case "project-import":
      return <ProjectImportDialog onClose={close} />;
    case "stage-source":
      return <StageSourceDialog onClose={close} />;
    case "notify":
      return <NotifyDialog onClose={close} />;
    case "accept-handoff":
      return (
        <AcceptHandoffDialog handoffId={dialog.id || ""} onClose={close} />
      );
    case "provider-edit":
      return <ProviderDialog providerId={dialog.id} onClose={close} />;
    case "environment-edit":
      return <EnvironmentDialog environmentId={dialog.id} onClose={close} />;
    case "schedule-edit":
      return <ScheduleDialog scheduleId={dialog.id} onClose={close} />;
    case "run-schedule":
      return <RunScheduleDialog scheduleId={dialog.id || ""} onClose={close} />;
    case "device-edit":
      return <DeviceDialog deviceId={dialog.id} onClose={close} />;
    case "test-result":
      return <TestResultDialog deviceId={dialog.id || ""} onClose={close} />;
    case "chat-search":
      return <ChatSearchDialog onClose={close} />;
    default:
      return null;
  }
}

function NewChatDialog({
  stage,
  onClose,
}: {
  stage: number;
  onClose: () => void;
}) {
  const { state, dispatch } = useApp();
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const title = String(data.get("title") || "").trim();
    if (!title) return setError("请输入 Chat 名称。");
    const isProject = data.get("scope") !== "personal";
    const stageId = isProject ? (Number(data.get("stage")) as Stage | 0) : 0;
    const harness = data.get("harness") as Harness;
    const environmentId = "local";
    const provider = state.providers.find(
      (item) =>
        item.environmentId === environmentId &&
        item.harness === harness &&
        item.enabled,
    );
    const chat = makeChat({
      title,
      projectId: isProject ? state.activeProjectId : null,
      stage: stageId,
      harness,
      environmentId,
      providerId: provider?.id || "",
    });
    dispatch({ type: "add-chat", chat });
    dispatch({
      type: "patch",
      patch: {
        activeChatId: chat.id,
        view: "chat",
        dialog: null,
        expandedStages: stageId
          ? [...new Set([...state.expandedStages, stageId])]
          : state.expandedStages,
      },
    });
  }
  return (
    <Modal
      title="新建 Chat"
      onClose={onClose}
      onSubmit={submit}
      submitLabel="创建 Chat"
      error={error}
    >
      <Field label="Chat 名称">
        <input
          name="title"
          maxLength={100}
          required
          autoFocus
          placeholder="例如：安全重试实现方案"
        />
      </Field>
      <fieldset className="field">
        <legend>归属</legend>
        <label>
          <input type="radio" name="scope" value="project" defaultChecked />{" "}
          Project
        </label>
        <label>
          <input type="radio" name="scope" value="personal" /> 独立 Chat
        </label>
      </fieldset>
      <Field label="阶段">
        <select name="stage" defaultValue={String(stage || 5)}>
          {STAGES.map((name, index) => (
            <option value={index + 1} key={name}>
              {String(index + 1).padStart(2, "0")} · {name}
            </option>
          ))}
          <option value="0">不指定阶段</option>
        </select>
      </Field>
      <Field label="使用我的 Harness">
        <select name="harness">
          <option>Codex</option>
          <option>Claude</option>
          <option>Copilot</option>
        </select>
      </Field>
      <p className="helper">
        Chat 默认仅保存在本机；不复制其他成员的完整会话或凭据。
      </p>
    </Modal>
  );
}

function InputsDialog({
  chatId,
  onClose,
}: {
  chatId: string;
  onClose: () => void;
}) {
  const { state, dispatch } = useApp();
  const chat = state.chats.find((item) => item.id === chatId);
  const [selected, setSelected] = useState<string[]>(chat?.inputs || []);
  const choices = state.materials.filter(
    (material) =>
      !chat?.projectId ||
      material.projectId === chat.projectId ||
      material.chatIds.includes(chatId),
  );
  if (!chat) return null;
  return (
    <Modal
      title="选择本次输入"
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        dispatch({
          type: "update-chat",
          id: chatId,
          patch: { inputs: selected },
        });
        dispatch({
          type: "patch",
          patch: {
            dialog: null,
            toast: "已更新本次输入；没有自动带入其他阶段物料。",
          },
        });
      }}
      submitLabel="保存选择"
    >
      <p className="helper">
        只选择本次 Agent 使用的版本。更新物料不会替换当前 Chat 输入。
      </p>
      <div className="choice-list">
        {choices.map((material) => (
          <label className="choice" key={material.id}>
            <input
              type="checkbox"
              checked={selected.includes(material.id)}
              onChange={(event) =>
                setSelected(
                  event.target.checked
                    ? [...selected, material.id]
                    : selected.filter((id) => id !== material.id),
                )
              }
            />
            <span>
              <strong>{material.name}</strong>
              <small>
                {material.version} · {material.status}
              </small>
            </span>
          </label>
        ))}
      </div>
    </Modal>
  );
}

function MaterialEditor({
  chatId,
  onClose,
}: {
  chatId: string;
  onClose: () => void;
}) {
  const { state, dispatch } = useApp();
  const chat = state.chats.find((item) => item.id === chatId);
  const [error, setError] = useState("");
  return (
    <Modal
      title="添加物料引用"
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const name = String(data.get("name") || "").trim();
        if (!name) return setError("请输入物料名称。");
        const type = data.get("type") as Material["type"];
        const material: Material = {
          id: crypto.randomUUID(),
          name,
          type,
          version: "v1",
          owner: "Yawei",
          projectId: chat?.projectId || null,
          stage: chat?.stage || 0,
          chatIds: chat ? [chat.id] : [],
          status: "参考资料",
          description: "用户添加的演示物料引用。",
          source: String(data.get("source") || "手动添加 · 演示"),
        };
        dispatch({ type: "add-material", material });
        if (chat)
          dispatch({
            type: "update-chat",
            id: chat.id,
            patch: { inputs: [...chat.inputs, material.id] },
          });
        dispatch({
          type: "patch",
          patch: { dialog: null, toast: "已添加物料引用，尚未读取外部内容。" },
        });
      }}
      submitLabel="添加物料"
      error={error}
    >
      <Field label="名称">
        <input
          name="name"
          required
          autoFocus
          placeholder="例如：发布流程 Figma 设计"
        />
      </Field>
      <Field label="类型">
        <select name="type">
          <option>文档</option>
          <option>Figma</option>
          <option>Git Repo</option>
          <option>笔记</option>
          <option>文件</option>
          <option>图片</option>
        </select>
      </Field>
      <Field label="来源链接或位置">
        <input
          name="source"
          placeholder="可选：repo path、Figma URL 或笔记位置"
        />
      </Field>
      <p className="helper">原型仅保存引用元数据，不会读取外部文件。</p>
    </Modal>
  );
}

function MaterialDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const { state, dispatch } = useApp();
  const material = state.materials.find((item) => item.id === id);
  const [stageId, setStageId] = useState(String(material?.stage || 0));
  const [projectOwned, setProjectOwned] = useState(!!material?.projectId);
  if (!material) return null;
  return (
    <Modal
      title="物料详情与关联"
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        dispatch({
          type: "update-material",
          id,
          patch: {
            projectId: projectOwned ? state.activeProjectId : null,
            stage: Number(stageId) as Stage | 0,
          },
        });
        dispatch({
          type: "patch",
          patch: { dialog: null, toast: "已保存物料归属；Chat 输入保持不变。" },
        });
      }}
      submitLabel="保存关联"
    >
      <div className="document-preview">
        <strong>{material.name}</strong>
        <p>{material.description}</p>
      </div>
      <dl className="detail-list">
        <dt>类型</dt>
        <dd>{material.type}</dd>
        <dt>版本</dt>
        <dd>{material.version}</dd>
        <dt>来源</dt>
        <dd>{material.source}</dd>
        <dt>所有者</dt>
        <dd>{material.owner}</dd>
      </dl>
      <label className="choice">
        <input
          type="checkbox"
          checked={projectOwned}
          onChange={(event) => setProjectOwned(event.target.checked)}
        />
        <span>归属当前 Project</span>
      </label>
      <Field label="Stage">
        <select
          value={stageId}
          onChange={(event) => setStageId(event.target.value)}
        >
          <option value="0">未指定</option>
          {STAGES.map((name, index) => (
            <option key={name} value={index + 1}>
              {String(index + 1).padStart(2, "0")} · {name}
            </option>
          ))}
        </select>
      </Field>
    </Modal>
  );
}

function PublishDialog({
  chatId,
  onClose,
}: {
  chatId: string;
  onClose: () => void;
}) {
  const { state, dispatch } = useApp();
  const chat = state.chats.find((item) => item.id === chatId);
  const [error, setError] = useState("");
  const [handoffEnabled, setHandoffEnabled] = useState(false);
  if (!chat) return null;
  return (
    <Modal
      title="发布阶段成果 / 交接"
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const title = String(data.get("title") || "").trim();
        const summary = String(data.get("summary") || "").trim();
        if (!title || !summary) return setError("请填写成果名称和摘要。");
        const material: Material = {
          id: crypto.randomUUID(),
          name: title,
          type: "文档",
          version: "v1",
          owner: "Yawei",
          projectId: chat.projectId,
          stage: chat.stage,
          chatIds: [chat.id],
          status: "已确认",
          description: summary,
          source: `Git · docs/agentic/stage-${chat.stage} · 本机草稿`,
        };
        dispatch({ type: "add-material", material });
        dispatch({
          type: "update-chat",
          id: chat.id,
          patch: {
            inputs: [...chat.inputs, material.id],
            messages: [
              ...chat.messages,
              {
                id: crypto.randomUUID(),
                role: "agent",
                text: `已生成阶段成果文件草稿：${title}。提交到仓库后，同事才能获取；本原型不会执行 Git 操作。`,
                createdAt: new Date().toISOString(),
              },
            ],
          },
        });
        const handoffStage = data.get("handoffStage");
        if (handoffStage)
          dispatch({
            type: "add-handoff",
            handoff: {
              id: crypto.randomUUID(),
              title,
              from: `Yawei → ${String(data.get("recipient") || "团队成员")}`,
              projectId: chat.projectId || state.activeProjectId,
              stage: Number(handoffStage) as Stage,
              inputs: [material.id],
              accepted: false,
            },
          });
        dispatch({
          type: "add-project-file",
          file: {
            id: crypto.randomUUID(),
            path: `docs/agentic/stage-${chat.stage}/${material.id}.md`,
            title,
            content: `# ${title}\n\n${summary}`,
          },
        });
        dispatch({
          type: "patch",
          patch: {
            dialog: null,
            toast: handoffStage
              ? "成果与交接草稿已生成，可到 Project 同步中预览。"
              : "成果草稿已生成，尚未提交到仓库。",
          },
        });
      }}
      submitLabel="生成成果草稿"
      error={error}
    >
      <Field label="成果名称">
        <input
          name="title"
          autoFocus
          required
          placeholder="例如：安全重试实现方案"
        />
      </Field>
      <Field label="摘要">
        <textarea
          name="summary"
          rows={4}
          required
          placeholder="说明主要结论、范围或待确认事项"
        />
      </Field>
      <label className="choice">
        <input
          type="checkbox"
          name="handoff"
          value="yes"
          checked={handoffEnabled}
          onChange={(event) => setHandoffEnabled(event.target.checked)}
        />
        <span>同时生成交接记录</span>
      </label>
      {handoffEnabled && (
        <div className="handoff-fields">
          <Field label="目标阶段">
            <select name="handoffStage" defaultValue="6">
              {STAGES.map((name, index) => (
                <option key={name} value={index + 1}>
                  {String(index + 1).padStart(2, "0")} · {name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="通知成员">
            <select name="recipient">
              <option>Li Chen</option>
              <option>Ming Wei</option>
              <option>Yawei Wang</option>
            </select>
          </Field>
        </div>
      )}
      <p className="helper">
        只生成文件草稿，不会提交 Git，也不自动推进下一阶段。
      </p>
    </Modal>
  );
}

function ShareDialog({
  chatId,
  onClose,
}: {
  chatId: string;
  onClose: () => void;
}) {
  const { state, dispatch } = useApp();
  const chat = state.chats.find((item) => item.id === chatId)!;
  const [includeHistory, setIncludeHistory] = useState(false);
  return (
    <Modal
      title="导出 Chat 快照"
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        const selected = includeHistory
          ? chat.messages
          : chat.messages.slice(-1);
        const body = selected
          .map(
            (message) =>
              `${message.role === "user" ? "用户" : message.harness || chat.harness}: ${message.text}`,
          )
          .join("\n\n");
        dispatch({
          type: "add-project-file",
          file: {
            id: crypto.randomUUID(),
            title: `${chat.title} · 对话快照`,
            path: `docs/agentic/snapshots/${chat.id}.md`,
            content: `# ${chat.title}\n\n${body}`,
          },
        });
        dispatch({ type: "update-chat", id: chatId, patch: { shared: true } });
        dispatch({
          type: "patch",
          patch: {
            dialog: null,
            toast: "快照草稿已生成；提交并同步后团队才能获取。",
          },
        });
      }}
      submitLabel="生成快照草稿"
    >
      <p className="helper">快照只分享明确选择的消息，不开启实时群聊。</p>
      <label className="choice">
        <input
          type="checkbox"
          checked={includeHistory}
          onChange={(event) => setIncludeHistory(event.target.checked)}
        />
        <span>包含完整对话历史（{chat.messages.length} 条）</span>
      </label>
    </Modal>
  );
}

function ProjectDialog({
  projectId,
  onClose,
}: {
  projectId?: string;
  onClose: () => void;
}) {
  const { state, dispatch } = useApp();
  const existing = state.projects.find((item) => item.id === projectId);
  const [error, setError] = useState("");
  return (
    <Modal
      title={existing ? "编辑 Project 来源" : "创建 Project"}
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const name = String(data.get("name") || "").trim();
        if (!name) return setError("请输入项目名称。");
        const remote = String(data.get("remote") || "").trim();
        const figma = String(data.get("figma") || "").trim();
        const repo = remote
          ? {
              remote,
              branch: String(data.get("branch") || "main").trim(),
              root: String(data.get("root") || "docs/agentic").trim(),
            }
          : undefined;
        if (
          remote &&
          !/^(git@[\w.-]+:[\w./-]+|https?:\/\/[^\s]+)$/.test(remote)
        )
          return setError("请输入有效的 Git SSH 或 HTTP(S) 地址。");
        if (figma && !/^https:\/\/(www\.)?figma\.com\//.test(figma))
          return setError("请输入有效的 HTTPS Figma 链接。");
        if (existing) {
          dispatch({
            type: "update-project",
            id: existing.id,
            patch: {
              name,
              description: String(data.get("description") || ""),
              repo,
              figma,
              localPath: String(data.get("localPath") || ""),
            },
          });
          dispatch({
            type: "patch",
            patch: { dialog: null, toast: "已更新 Project 来源配置。" },
          });
          return;
        }
        const id =
          name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "") || crypto.randomUUID();
        const project: Project = {
          id,
          name,
          description: String(data.get("description") || ""),
          repo,
          figma,
          localPath: String(data.get("localPath") || ""),
          stageSources: {},
        };
        dispatch({ type: "add-project", project });
        dispatch({
          type: "patch",
          patch: {
            activeProjectId: id,
            view: "overview",
            dialog: null,
            toast: data.get("scaffold")
              ? "已创建 Project 和阶段资料骨架草稿，可在同步页预览。"
              : "已创建 Project。",
          },
        });
        if (data.get("scaffold"))
          dispatch({
            type: "add-project-file",
            file: {
              id: crypto.randomUUID(),
              path: `${repo?.root || "docs/agentic"}/README.md`,
              title: `${name} · 六阶段资料骨架`,
              content: `# ${name}\n\n${STAGES.map((stage, index) => `## 0${index + 1} ${stage}`).join("\n\n")}`,
            },
          });
      }}
      submitLabel={existing ? "保存来源" : "创建 Project"}
      error={error}
    >
      <Field label="Project 名称">
        <input
          name="name"
          required
          defaultValue={existing?.name || ""}
          autoFocus
          placeholder="产品或项目名称"
        />
      </Field>
      <Field label="简介">
        <input
          name="description"
          defaultValue={existing?.description || ""}
          placeholder="可选"
        />
      </Field>
      <Field label="Git Repo（可选）">
        <input
          name="remote"
          defaultValue={existing?.repo?.remote || ""}
          placeholder="git@devtopia.company:team/product.git"
        />
      </Field>
      <div className="form-columns">
        <Field label="Branch">
          <input
            name="branch"
            defaultValue={existing?.repo?.branch || "main"}
          />
        </Field>
        <Field label="阶段资料目录">
          <input
            name="root"
            defaultValue={existing?.repo?.root || "docs/agentic"}
          />
        </Field>
      </div>
      <Field label="Figma（可选）">
        <input
          name="figma"
          defaultValue={existing?.figma || ""}
          placeholder="https://www.figma.com/design/…"
        />
      </Field>
      <Field label="本机仓库路径">
        <input
          name="localPath"
          defaultValue={existing?.localPath || ""}
          placeholder="~/work/product"
        />
      </Field>
      {!existing && (
        <label className="choice">
          <input type="checkbox" name="scaffold" value="yes" />
          <span>同时准备六阶段资料骨架（生成预览草稿）</span>
        </label>
      )}
      <p className="helper">
        所有来源都可跳过并在之后配置。原型不会创建目录或执行 Git 操作。
      </p>
    </Modal>
  );
}

function ProjectImportDialog({ onClose }: { onClose: () => void }) {
  const { dispatch } = useApp();
  const [error, setError] = useState("");
  return (
    <Modal
      title="导入 Project 配置"
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        try {
          const data = new FormData(event.currentTarget);
          const raw = JSON.parse(String(data.get("config") || ""));
          if (!raw.id || !raw.name) throw new Error("配置缺少项目 ID 或名称。");
          const project: Project = {
            id: String(raw.id),
            name: String(raw.name),
            description: String(raw.description || ""),
            repo: raw.repo || undefined,
            figma: String(raw.figma || ""),
            localPath: String(data.get("localPath") || ""),
            stageSources: raw.stageSources || {},
          };
          dispatch({ type: "add-project", project });
          dispatch({
            type: "patch",
            patch: {
              activeProjectId: project.id,
              view: "overview",
              dialog: null,
              toast: "Project 配置已导入；没有导入其他人的 Chat 或凭据。",
            },
          });
        } catch (issue) {
          setError(
            issue instanceof Error ? issue.message : "配置 JSON 格式无效。",
          );
        }
      }}
      submitLabel="导入配置"
      error={error}
    >
      <Field label="项目配置 JSON">
        <textarea name="config" rows={9} required autoFocus />
      </Field>
      <Field label="本机仓库路径（可选）">
        <input name="localPath" placeholder="~/work/product" />
      </Field>
    </Modal>
  );
}

function StageSourceDialog({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useApp();
  const project = state.projects.find(
    (item) => item.id === state.activeProjectId,
  )!;
  const source = project.stageSources[state.stage] || {
    remote: project.repo?.remote || "",
    folder: project.repo?.root || "",
    figma: project.figma || "",
  };
  const [error, setError] = useState("");
  return (
    <Modal
      title="阶段来源与同步"
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const next = {
          remote: String(data.get("remote") || "").trim(),
          folder: String(data.get("folder") || "").trim(),
          figma: String(data.get("figma") || "").trim(),
          interval: Number(data.get("interval")),
        };
        if (
          next.remote &&
          !/^(git@[\w.-]+:[\w./-]+|https?:\/\/[^\s]+)$/.test(next.remote)
        )
          return setError("请输入有效的仓库地址。");
        if (next.figma && !/^https:\/\/(www\.)?figma\.com\//.test(next.figma))
          return setError("请输入有效的 Figma 链接。");
        dispatch({
          type: "update-project",
          id: project.id,
          patch: {
            stageSources: { ...project.stageSources, [state.stage]: next },
          },
        });
        dispatch({
          type: "patch",
          patch: { dialog: null, toast: "已保存阶段来源与本机检查偏好。" },
        });
      }}
      submitLabel="保存设置"
      error={error}
    >
      <p className="helper">
        默认沿用 Project 来源；此处可为本阶段指定 repo / folder 与
        Figma。定时间隔仅保存到本机。
      </p>
      <Field label="Git Repo（可选）">
        <input name="remote" defaultValue={source.remote} />
      </Field>
      <Field label="Repo 内 folder">
        <input name="folder" defaultValue={source.folder} />
      </Field>
      <Field label="Figma 链接">
        <input name="figma" defaultValue={source.figma} />
      </Field>
      <Field label="本机自动检查间隔">
        <select name="interval" defaultValue={String(source.interval || 0)}>
          <option value="0">关闭 · 手动检查</option>
          <option value="5">每 5 分钟</option>
          <option value="15">每 15 分钟</option>
          <option value="30">每 30 分钟</option>
          <option value="60">每 60 分钟</option>
        </select>
      </Field>
      <p className="helper">不会提交、推送或替换 Chat 输入。</p>
    </Modal>
  );
}

function NotifyDialog({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useApp();
  const project = state.projects.find(
    (item) => item.id === state.activeProjectId,
  )!;
  const materials = state.materials.filter(
    (item) => item.projectId === project.id && item.stage === state.stage,
  );
  const [error, setError] = useState("");
  return (
    <Modal
      title="发出成果通知"
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const title = String(data.get("title") || "").trim();
        const materialIds = data.getAll("material").map(String);
        const recipients = data.getAll("person").map(String);
        if (!title || !materialIds.length || !recipients.length)
          return setError("请填写摘要，并选择至少一项物料和一位同事。");
        const notification = {
          id: crypto.randomUUID(),
          projectId: project.id,
          stage: state.stage,
          title,
          recipients,
          materialIds,
        };
        dispatch({ type: "add-notification", notification });
        dispatch({
          type: "add-project-file",
          file: {
            id: notification.id,
            path: `docs/agentic/notifications/${notification.id}.json`,
            title: "成果通知 · " + title,
            content: JSON.stringify(notification, null, 2),
          },
        });
        dispatch({
          type: "patch",
          patch: { dialog: null, toast: "通知草稿已生成，没有发送消息。" },
        });
      }}
      submitLabel="生成通知草稿"
      error={error}
    >
      <Field label="通知摘要">
        <input name="title" required autoFocus />
      </Field>
      <fieldset className="choice-list">
        <legend>选择要分享的物料</legend>
        {materials.map((item) => (
          <label className="choice" key={item.id}>
            <input type="checkbox" name="material" value={item.id} />
            <span>
              {item.name}
              <small>{item.version}</small>
            </span>
          </label>
        ))}
      </fieldset>
      <fieldset className="choice-list">
        <legend>@同事</legend>
        {["Li Chen", "Ming Wei", "Yawei Wang"].map((person) => (
          <label className="choice" key={person}>
            <input type="checkbox" name="person" value={person} />
            <span>@{person}</span>
          </label>
        ))}
      </fieldset>
    </Modal>
  );
}

function AcceptHandoffDialog({
  handoffId,
  onClose,
}: {
  handoffId: string;
  onClose: () => void;
}) {
  const { state, dispatch } = useApp();
  const handoff = state.inbox.find((item) => item.id === handoffId);
  const [inputs, setInputs] = useState(handoff?.inputs || []);
  const [harness, setHarness] = useState<Harness>("Codex");
  if (!handoff) return null;
  return (
    <Modal
      title="接收成果并创建 Chat"
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        const provider = state.providers.find(
          (item) =>
            item.environmentId === "local" &&
            item.harness === harness &&
            item.enabled,
        );
        const chat = makeChat({
          title: handoff.title,
          projectId: handoff.projectId,
          stage: handoff.stage,
          harness,
          providerId: provider?.id || "",
          environmentId: "local",
          inputs,
        });
        dispatch({ type: "add-chat", chat });
        dispatch({
          type: "patch",
          patch: {
            inbox: state.inbox.map((item) =>
              item.id === handoff.id ? { ...item, accepted: true } : item,
            ),
            activeChatId: chat.id,
            view: "chat",
            dialog: null,
          },
        });
      }}
      submitLabel="确认并创建 Chat"
    >
      <p className="helper">只带入你勾选的成果版本；不会自动启动 Agent。</p>
      {handoff.inputs.map((id) => {
        const material = state.materials.find((item) => item.id === id);
        return (
          <label className="choice" key={id}>
            <input
              type="checkbox"
              checked={inputs.includes(id)}
              onChange={(event) =>
                setInputs(
                  event.target.checked
                    ? [...inputs, id]
                    : inputs.filter((item) => item !== id),
                )
              }
            />
            <span>
              {material?.name}
              <small>{material?.version}</small>
            </span>
          </label>
        );
      })}
      <Field label="使用我的 Harness">
        <select
          value={harness}
          onChange={(event) => setHarness(event.target.value as Harness)}
        >
          <option>Codex</option>
          <option>Claude</option>
          <option>Copilot</option>
        </select>
      </Field>
    </Modal>
  );
}

function ProviderDialog({
  providerId,
  onClose,
}: {
  providerId?: string;
  onClose: () => void;
}) {
  const { state, dispatch } = useApp();
  const existing = state.providers.find((item) => item.id === providerId);
  const [error, setError] = useState("");
  return (
    <Modal
      title={existing ? "编辑 Provider" : "添加 Provider"}
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const name = String(data.get("name") || "").trim();
        const harness = data.get("harness") as Harness;
        const environmentId = String(data.get("environmentId"));
        const model = String(data.get("model") || "").trim();
        if (!name || !model) return setError("请填写显示名称和模型标签。");
        if (existing)
          dispatch({
            type: "update-provider",
            id: existing.id,
            patch: { name, harness, environmentId, model },
          });
        else
          dispatch({
            type: "add-provider",
            provider: {
              id: crypto.randomUUID(),
              name,
              harness,
              environmentId,
              model,
              enabled: true,
            },
          });
        dispatch({
          type: "patch",
          patch: { dialog: null, toast: "Provider 配置已保存。" },
        });
      }}
      submitLabel="保存配置"
      error={error}
    >
      <Field label="显示名称">
        <input
          name="name"
          defaultValue={existing?.name || ""}
          required
          autoFocus
        />
      </Field>
      <Field label="Harness">
        <select name="harness" defaultValue={existing?.harness || "Codex"}>
          <option>Codex</option>
          <option>Claude</option>
          <option>Copilot</option>
        </select>
      </Field>
      <Field label="所属环境">
        <select
          name="environmentId"
          defaultValue={existing?.environmentId || "local"}
        >
          {state.environments.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="模型配置标签">
        <input
          name="model"
          defaultValue={existing?.model || "使用 CLI 当前配置"}
          required
        />
      </Field>
      <p className="helper">
        请先在对应环境手动登录 Harness / 配置模型。这里不收集账号或 API Key。
      </p>
    </Modal>
  );
}

function EnvironmentDialog({
  environmentId,
  onClose,
}: {
  environmentId?: string;
  onClose: () => void;
}) {
  const { state, dispatch } = useApp();
  const existing = state.environments.find((item) => item.id === environmentId);
  const [error, setError] = useState("");
  return (
    <Modal
      title={existing ? "编辑连接环境" : "添加连接环境"}
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const name = String(data.get("name") || "").trim();
        const type = data.get("type") as "lan" | "ssh";
        const address = String(data.get("address") || "").trim();
        if (!name || !address) return setError("请填写名称和连接地址。");
        if (type === "lan" && !/^https?:\/\//.test(address))
          return setError("局域网服务地址需要 HTTP 或 HTTPS。");
        const payload = {
          name,
          type,
          address,
          connected: false,
          hostOs: String(data.get("hostOs") || "windows") as
            | "macos"
            | "windows"
            | "linux",
          user: String(data.get("user") || ""),
          port: Number(data.get("port") || 22),
          identity: String(data.get("identity") || ""),
        };
        if (existing)
          dispatch({
            type: "update-environment",
            id: existing.id,
            patch: payload,
          });
        else
          dispatch({
            type: "add-environment",
            environment: { id: crypto.randomUUID(), ...payload },
          });
        dispatch({
          type: "patch",
          patch: { dialog: null, toast: "已保存连接配置；尚未连接真实环境。" },
        });
      }}
      submitLabel="保存环境"
      error={error}
    >
      <Field label="名称">
        <input
          name="name"
          required
          defaultValue={existing?.name || ""}
          autoFocus
        />
      </Field>
      <Field label="连接方式">
        <select
          name="type"
          defaultValue={existing?.type === "ssh" ? "ssh" : "lan"}
        >
          <option value="lan">局域网 · 个人设备上的 Harness</option>
          <option value="ssh">SSH · 远程开发机</option>
        </select>
      </Field>
      <Field label="服务地址或 SSH 主机">
        <input
          name="address"
          required
          defaultValue={existing?.address || ""}
          placeholder="http://dev-win.internal:4310 / dev-linux.internal"
        />
      </Field>
      <div className="form-columns">
        <Field label="执行主机系统">
          <select name="hostOs" defaultValue={existing?.hostOs || "windows"}>
            <option value="macos">macOS</option>
            <option value="windows">Windows</option>
            <option value="linux">Linux</option>
          </select>
        </Field>
        <Field label="SSH 用户名">
          <input name="user" defaultValue={existing?.user || "yawei"} />
        </Field>
      </div>
      <Field label="SSH 密钥路径">
        <input
          name="identity"
          defaultValue={existing?.identity || "~/.ssh/id_ed25519"}
        />
      </Field>
      <p className="helper">
        仅保存演示信息；不会连接主机、读取密钥或转存凭据。
      </p>
    </Modal>
  );
}

function ScheduleDialog({
  scheduleId,
  onClose,
}: {
  scheduleId?: string;
  onClose: () => void;
}) {
  const { state, dispatch } = useApp();
  const existing = state.schedules.find((item) => item.id === scheduleId);
  const [error, setError] = useState("");
  return (
    <Modal
      title={existing ? "编辑定时任务" : "新建定时任务"}
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const name = String(data.get("name") || "").trim();
        const prompt = String(data.get("prompt") || "").trim();
        if (!name || !prompt) return setError("请填写任务名称和执行指令。");
        const schedule: Schedule = {
          id: existing?.id || crypto.randomUUID(),
          name,
          prompt,
          environmentId: String(data.get("environmentId")),
          providerId: String(data.get("providerId")),
          projectId:
            data.get("scope") === "project" ? state.activeProjectId : null,
          stage: Number(data.get("stage")) as Stage | 0,
          cadence: data.get("cadence") as Schedule["cadence"],
          time: String(data.get("time")),
          enabled: true,
          inputs: [],
        };
        if (existing)
          dispatch({
            type: "update-schedule",
            id: existing.id,
            patch: schedule,
          });
        else dispatch({ type: "add-schedule", schedule });
        dispatch({
          type: "patch",
          patch: {
            dialog: null,
            toast: "定时任务配置已保存；没有创建后台计时器。",
          },
        });
      }}
      submitLabel="保存任务"
      error={error}
    >
      <Field label="任务名称">
        <input
          name="name"
          required
          defaultValue={existing?.name || ""}
          autoFocus
        />
      </Field>
      <Field label="执行指令">
        <textarea
          name="prompt"
          rows={3}
          required
          defaultValue={existing?.prompt || ""}
        />
      </Field>
      <div className="form-columns">
        <Field label="执行环境">
          <select
            name="environmentId"
            defaultValue={existing?.environmentId || "local"}
          >
            {state.environments.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Provider">
          <select
            name="providerId"
            defaultValue={existing?.providerId || state.providers[0]?.id}
          >
            {state.providers
              .filter((item) => item.enabled)
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
          </select>
        </Field>
      </div>
      <div className="form-columns">
        <Field label="重复方式">
          <select name="cadence" defaultValue={existing?.cadence || "weekdays"}>
            <option value="once">单次</option>
            <option value="daily">每天</option>
            <option value="weekdays">工作日</option>
            <option value="weekly">每周</option>
          </select>
        </Field>
        <Field label="执行时间">
          <input
            name="time"
            type="time"
            defaultValue={existing?.time || "09:00"}
          />
        </Field>
      </div>
      <div className="form-columns">
        <Field label="归属">
          <select
            name="scope"
            defaultValue={existing?.projectId ? "project" : "personal"}
          >
            <option value="project">当前 Project</option>
            <option value="personal">独立任务</option>
          </select>
        </Field>
        <Field label="阶段">
          <select name="stage" defaultValue={String(existing?.stage || 5)}>
            <option value="0">未指定</option>
            {STAGES.map((name, index) => (
              <option key={name} value={index + 1}>
                {name}
              </option>
            ))}
          </select>
        </Field>
      </div>
    </Modal>
  );
}

function RunScheduleDialog({
  scheduleId,
  onClose,
}: {
  scheduleId: string;
  onClose: () => void;
}) {
  const { state, dispatch } = useApp();
  const task = state.schedules.find((item) => item.id === scheduleId);
  if (!task) return null;
  return (
    <Modal
      title="手动运行定时任务（演示）"
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        const provider = state.providers.find(
          (item) => item.id === task.providerId,
        );
        const chat = makeChat({
          title: `${task.name} · 定时演示`,
          projectId: task.projectId,
          stage: task.stage,
          harness: provider?.harness || "Codex",
          providerId: task.providerId,
          environmentId: task.environmentId,
        });
        chat.messages.push(
          {
            id: crypto.randomUUID(),
            role: "user",
            text: task.prompt,
            createdAt: new Date().toISOString(),
          },
          {
            id: crypto.randomUUID(),
            role: "agent",
            text: "这是手动触发的定时任务演示，没有调用真实 Agent 或后台任务。",
            harness: provider?.harness,
            createdAt: new Date().toISOString(),
          },
        );
        dispatch({ type: "add-chat", chat });
        dispatch({
          type: "patch",
          patch: {
            activeChatId: chat.id,
            view: "chat",
            dialog: null,
            toast: "已创建一次新的私有 Chat。",
          },
        });
      }}
      submitLabel="创建演示 Chat"
    >
      <p>将以任务配置创建一个新 Chat，并使用用户所选 Harness 与环境。</p>
      <p className="helper">不复制来源 Chat 的完整历史，也不启动真实 Agent。</p>
    </Modal>
  );
}

function DeviceDialog({
  deviceId,
  onClose,
}: {
  deviceId?: string;
  onClose: () => void;
}) {
  const { state, dispatch } = useApp();
  const existing = state.devices.find((item) => item.id === deviceId);
  const [error, setError] = useState("");
  return (
    <Modal
      title={existing ? "编辑测试目标" : "添加测试目标"}
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const name = String(data.get("name") || "").trim();
        const profile = data.get("profile") as Device["profile"];
        const target = String(data.get("target") || "").trim();
        if (!name || !target) return setError("请填写名称与目标标识。");
        const env = state.environments.find(
          (item) => item.id === String(data.get("environmentId")),
        );
        if (profile === "ios" && env?.hostOs !== "macos")
          return setError("iOS Simulator 需要 macOS 执行环境。");
        const device: Device = {
          id: existing?.id || crypto.randomUUID(),
          name,
          profile,
          environmentId: String(data.get("environmentId")),
          target,
          running: existing?.running || false,
        };
        if (existing)
          dispatch({ type: "update-device", id: existing.id, patch: device });
        else dispatch({ type: "add-device", device });
        dispatch({
          type: "patch",
          patch: { dialog: null, toast: "测试目标已保存。" },
        });
      }}
      submitLabel="保存目标"
      error={error}
    >
      <Field label="名称">
        <input
          name="name"
          autoFocus
          required
          defaultValue={existing?.name || ""}
        />
      </Field>
      <Field label="平台与适配器">
        <select name="profile" defaultValue={existing?.profile || "browser"}>
          <option value="browser">Browser · Playwright</option>
          <option value="android">Mobile · Android</option>
          <option value="ios">Mobile · iOS</option>
          <option value="electron">Desktop · Electron</option>
          <option value="windows">Desktop · Windows Native</option>
          <option value="macos">Desktop · macOS Native（适配待验证）</option>
        </select>
      </Field>
      <Field label="执行环境">
        <select
          name="environmentId"
          defaultValue={existing?.environmentId || "local"}
        >
          {state.environments.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="目标 URL / Device ID / App ID">
        <input name="target" required defaultValue={existing?.target || ""} />
      </Field>
      <p className="helper">测试套件可在 Devices 设置页按环境选择安装。</p>
    </Modal>
  );
}

function TestResultDialog({
  deviceId,
  onClose,
}: {
  deviceId: string;
  onClose: () => void;
}) {
  const { state, dispatch } = useApp();
  const device = state.devices.find((item) => item.id === deviceId);
  const chat = state.chats.find((item) => item.id === state.activeChatId);
  const [saved, setSaved] = useState(false);
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!chat || !device) return;
    const material: Material = {
      id: crypto.randomUUID(),
      name: `${device.name} · E2E Run`,
      type: "测试记录",
      version: new Date().toLocaleString(),
      owner: "Yawei",
      projectId: chat.projectId,
      stage: 6,
      chatIds: [chat.id],
      status: "演示记录",
      description: "此结果为模拟输出，未实际连接测试平台或运行测试。",
      source: `${device.profile} · 测试目标 ${device.target}`,
    };
    dispatch({ type: "add-material", material });
    dispatch({
      type: "update-chat",
      id: chat.id,
      patch: { inputs: [...chat.inputs, material.id], deviceGranted: false },
    });
    dispatch({
      type: "patch",
      patch: { dialog: null, toast: "演示测试记录已保存为物料。" },
    });
  };
  return (
    <Modal
      title="E2E 测试结果（演示）"
      onClose={onClose}
      onSubmit={saved ? save : undefined}
      submitLabel="保存测试记录"
    >
      <p>
        <Badge tone="amber">模拟结果</Badge> {device?.name}
      </p>
      <div className="document-preview">
        ✓ 页面启动\n✓ 用户路径检查\n✓ 错误状态复核\n\n本原型没有运行真实测试。
      </div>
      <label className="choice">
        <input
          type="checkbox"
          checked={saved}
          onChange={(event) => setSaved(event.target.checked)}
        />
        <span>保存为当前 Chat / E2E Test 阶段物料</span>
      </label>
    </Modal>
  );
}

function ChatSearchDialog({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useApp();
  const [query, setQuery] = useState("");
  const chats = useMemo(
    () =>
      state.chats.filter((chat) =>
        chat.title.toLowerCase().includes(query.toLowerCase()),
      ),
    [state.chats, query],
  );
  return (
    <Modal title="搜索 Chat" onClose={onClose}>
      <Field label="Chat 标题">
        <input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="输入关键词"
        />
      </Field>
      <div className="chat-search-results">
        {chats.map((chat) => (
          <button
            className="chat-nav"
            key={chat.id}
            onClick={() =>
              dispatch({
                type: "patch",
                patch: { activeChatId: chat.id, view: "chat", dialog: null },
              })
            }
          >
            <Icon name={chat.archived ? "archive" : "message"} size={14} />
            <span>{chat.title}</span>
          </button>
        ))}
      </div>
    </Modal>
  );
}

function makeChat({
  title,
  projectId,
  stage,
  harness,
  environmentId,
  providerId,
  inputs = [],
}: {
  title: string;
  projectId: string | null;
  stage: number;
  harness: Harness;
  environmentId: string;
  providerId: string;
  inputs?: string[];
}): Chat {
  return {
    id: crypto.randomUUID(),
    title,
    projectId,
    stage: stage as Chat["stage"],
    harness,
    providerId,
    environmentId,
    shared: false,
    archived: false,
    inputs,
    messages: [],
    draft: "",
    browserUrl: "https://demo.internal/publish",
    browserMode: "browse",
    browserGranted: false,
    browserChecked: false,
    deviceGranted: false,
    planApproved: false,
  };
}
