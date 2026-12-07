import { useApp } from "../../app/AppContext";
import { STAGES, stageLabel, type Material, type Stage } from "../../app/model";
import { Avatar, Badge, Button, EmptyState } from "../../components/Controls";
import { Icon } from "../../components/Icon";

const hints = [
  "明确问题、用户与行为边界",
  "验证主要交互与异常状态",
  "确认视觉、组件与响应式",
  "把已确认行为转成验收依据",
  "实现、审阅与集成交付",
  "验证真实路径，闭环产品缺陷",
];

export function OverviewPage() {
  const { state, dispatch } = useApp();
  const project = state.projects.find(
    (item) => item.id === state.activeProjectId,
  )!;
  const openNewChat = (stageId?: number) =>
    dispatch({
      type: "patch",
      patch: {
        dialog: { kind: "new-chat", id: stageId ? String(stageId) : undefined },
      },
    });
  const chats = state.chats.filter(
    (chat) => chat.projectId === project.id && !chat.archived,
  );
  return (
    <section className="page">
      <div className="page-heading">
        <div className="eyebrow">PRODUCT PROJECT</div>
        <h1>{project.name}</h1>
        <p>一个持续演进的产品，多项工作同时推进。</p>
      </div>
      <ProjectSummary />
      <div className="project-banner">
        <div>
          <strong>团队通过成果协作</strong>
          <p>在自己的 Chat 工作，按需引用资料、审阅和交接。</p>
        </div>
        <Button variant="primary" icon="plus" onClick={() => openNewChat()}>
          新建 Chat
        </Button>
      </div>
      <div className="section-heading">
        <h2>六个工作阶段</h2>
        <span>各自推进 · 按需关联</span>
      </div>
      <div className="stage-grid">
        {STAGES.map((name, index) => {
          const num = (index + 1) as Stage;
          const count = chats.filter((chat) => chat.stage === num).length;
          return (
            <button
              className="stage-card"
              key={name}
              onClick={() =>
                dispatch({
                  type: "patch",
                  patch: { view: "stage", stage: num, stageTab: "overview" },
                })
              }
            >
              <span className="phase-index">
                PHASE {String(num).padStart(2, "0")}
              </span>
              <h3>{name}</h3>
              <p>{hints[index]}</p>
              <div className="stage-card-footer">
                <span>{count ? `${count} 条 Chat` : "可随时开始"}</span>
                <Icon name="arrow" size={15} />
              </div>
            </button>
          );
        })}
      </div>
      <div className="section-heading">
        <h2>最近的工作</h2>
        <span>不同需求可以处在不同阶段</span>
      </div>
      <div className="work-list">
        {chats.slice(0, 5).map((chat) => (
          <button
            className="work-row"
            key={chat.id}
            onClick={() =>
              dispatch({
                type: "patch",
                patch: { activeChatId: chat.id, view: "chat" },
              })
            }
          >
            <span className="stage-number">
              {String(chat.stage || 0).padStart(2, "0")}
            </span>
            <span>
              <strong>{chat.title}</strong>
              <small>
                {stageLabel(chat.stage)} · {chat.harness}
              </small>
            </span>
            <Icon name="arrow" size={15} />
          </button>
        ))}
      </div>
    </section>
  );
}

export function StagePage() {
  const { state, dispatch } = useApp();
  const project = state.projects.find(
    (item) => item.id === state.activeProjectId,
  )!;
  const n = state.stage;
  const materials = state.materials.filter(
    (item) =>
      item.projectId === project.id &&
      item.stage === n &&
      item.name.toLowerCase().includes(state.search.toLowerCase()),
  );
  const chats = state.chats.filter(
    (item) =>
      item.projectId === project.id && item.stage === n && !item.archived,
  );
  const source = project.stageSources[n] || {
    remote: project.repo?.remote || "",
    folder: project.repo?.root || "",
    figma: project.figma || "",
  };
  const notes = state.notifications.filter(
    (item) => item.projectId === project.id && item.stage === n,
  );
  return (
    <section className="page">
      <div className="page-heading row-between">
        <div>
          <div className="eyebrow">
            PHASE {String(n).padStart(2, "0")} / {project.name}
          </div>
          <h1>{STAGES[n - 1]}</h1>
          <p>{hints[n - 1]} · 独立推进，成果按需引用。</p>
        </div>
        <Button
          variant="primary"
          icon="plus"
          onClick={() =>
            dispatch({
              type: "patch",
              patch: { dialog: { kind: "new-chat", id: String(n) } },
            })
          }
        >
          新建 Chat
        </Button>
      </div>
      <div className="stage-page-tabs" role="group" aria-label="阶段页面">
        <Button
          className={state.stageTab === "overview" ? "selected" : ""}
          aria-pressed={state.stageTab === "overview"}
          onClick={() =>
            dispatch({ type: "patch", patch: { stageTab: "overview" } })
          }
        >
          概览
        </Button>
        <Button
          className={state.stageTab === "materials" ? "selected" : ""}
          aria-pressed={state.stageTab === "materials"}
          onClick={() =>
            dispatch({ type: "patch", patch: { stageTab: "materials" } })
          }
        >
          物料管理
        </Button>
      </div>
      {state.stageTab === "materials" ? (
        <>
          <div className="section-heading">
            <h2>本阶段物料 · {materials.length}</h2>
            <Button
              onClick={() =>
                dispatch({
                  type: "patch",
                  patch: { dialog: { kind: "add-material" } },
                })
              }
            >
              添加物料
            </Button>
          </div>
          <p className="helper">
            按 Stage 归属筛选，包含同时关联 Chat / Project
            的物料。关联不会自动带入 Agent。
          </p>
          <SearchInput />
        </>
      ) : (
        <>
          {n === 6 && (
            <article className="settings-card e2e-summary">
              <div className="row-between">
                <div>
                  <div className="eyebrow">MULTI-PLATFORM VALIDATION</div>
                  <h2>Browser · Mobile · Desktop</h2>
                </div>
                <Button
                  onClick={() =>
                    dispatch({ type: "patch", patch: { view: "devices" } })
                  }
                >
                  设备与套件
                </Button>
              </div>
              <p className="helper">
                为每个执行环境管理测试目标与按需安装的套件，再授权当前 Chat 的
                Agent 参与测试。
              </p>
              <div className="platform-chips">
                <Badge>Browser · Playwright</Badge>
                <Badge>Mobile · Android / iOS</Badge>
                <Badge>Desktop · Electron / Native</Badge>
              </div>
            </article>
          )}
          <div className="sync-source-grid">
            <article className="settings-card">
              <div className="row-between">
                <h2>来源与定时同步</h2>
                <Button
                  onClick={() =>
                    dispatch({
                      type: "patch",
                      patch: { dialog: { kind: "stage-source" } },
                    })
                  }
                >
                  配置
                </Button>
              </div>
              <p>Git：{source.remote || "未配置"}</p>
              <p>Folder：{source.folder || "整个仓库"}</p>
              <p>Figma：{source.figma || "未配置"}</p>
              <p>
                {source.interval
                  ? `每 ${source.interval} 分钟检查`
                  : "手动检查"}{" "}
                ·{" "}
                {source.checkedAt
                  ? `最近检查 ${new Date(source.checkedAt).toLocaleTimeString("zh-CN")}`
                  : "尚未检查"}
              </p>
              <Button
                disabled={!source.remote && !source.figma}
                onClick={() => {
                  dispatch({
                    type: "update-project",
                    id: project.id,
                    patch: {
                      stageSources: {
                        ...project.stageSources,
                        [n]: { ...source, checkedAt: new Date().toISOString() },
                      },
                    },
                  });
                  dispatch({
                    type: "patch",
                    patch: {
                      toast: "已演示检查来源；不会提交、推送或替换 Chat 输入。",
                    },
                  });
                }}
              >
                检查更新（演示）
              </Button>
              <p className="helper">
                只发现来源变更，不提交、不推送、不替换当前 Chat 输入。
              </p>
            </article>
            <article className="settings-card">
              <div className="row-between">
                <h2>阶段 Skills</h2>
                <Badge>启动前准备</Badge>
              </div>
              <p>
                共享位置：<code>.agents/skills/</code>
              </p>
              {(n === 6
                ? [
                    "esri-browser-e2e-test-case",
                    "esri-app-e2e-test-case",
                    "esri-desktop-e2e-test-case",
                  ]
                : n === 5
                  ? ["esri-coding", "esri-auto-fix", "esri-review-pr"]
                  : ["esri-ux-implement", "esri-ux-review", "esri-coding"]
              ).map((skill) => (
                <div className="stage-skill" key={skill}>
                  <code>{skill}</code>
                </div>
              ))}
              <p className="helper">
                Claude 使用 .claude/skills 兼容副本。原型不写入文件或安装插件。
              </p>
              <Button
                onClick={() =>
                  dispatch({
                    type: "patch",
                    patch: { toast: "已演示准备阶段 Skills；未修改真实目录。" },
                  })
                }
              >
                演示准备 Skills
              </Button>
            </article>
          </div>
          <div className="section-heading">
            <h2>本阶段 Chat · {chats.length}</h2>
          </div>
          <div className="settings-card">
            {chats.length ? (
              chats.map((chat) => (
                <button
                  className="stage-chat-row"
                  key={chat.id}
                  onClick={() =>
                    dispatch({
                      type: "patch",
                      patch: { activeChatId: chat.id, view: "chat" },
                    })
                  }
                >
                  <span>
                    <Icon name="message" /> {chat.title}
                  </span>
                  <Badge>本机私有</Badge>
                </button>
              ))
            ) : (
              <p className="empty-small">还没有 Chat，可以随时开始。</p>
            )}
          </div>
          <div className="section-heading">
            <h2>阶段物料 · {materials.length}</h2>
            <Button
              onClick={() =>
                dispatch({ type: "patch", patch: { stageTab: "materials" } })
              }
            >
              管理物料
            </Button>
          </div>
          <div className="settings-card">
            {materials.slice(0, 4).map((item) => (
              <MaterialRow key={item.id} material={item} />
            ))}
            {!materials.length && (
              <p className="empty-small">
                添加参考资料，或从 Chat 整理阶段成果。
              </p>
            )}
          </div>
          <div className="section-heading">
            <h2>成果通知</h2>
            <Button
              icon="bell"
              disabled={!materials.length}
              onClick={() =>
                dispatch({
                  type: "patch",
                  patch: { dialog: { kind: "notify" } },
                })
              }
            >
              发出通知 / @同事
            </Button>
          </div>
          <div className="settings-card">
            <p className="helper">手动选择成果和收件人，生成 Git 通知记录。</p>
            {notes.map((item) => (
              <article className="stage-notification" key={item.id}>
                <strong>{item.title}</strong>
                <p>{item.recipients.map((name) => `@${name}`).join(" · ")}</p>
                <Badge tone="amber">待提交草稿</Badge>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export function MaterialsPage() {
  const { state, dispatch } = useApp();
  const project = state.projects.find(
    (item) => item.id === state.activeProjectId,
  )!;
  const materials = state.materials.filter(
    (item) =>
      item.projectId === project.id &&
      item.name.toLowerCase().includes(state.search.toLowerCase()),
  );
  return (
    <section className="page">
      <div className="page-heading row-between">
        <div>
          <div className="eyebrow">PROJECT ASSETS</div>
          <h1>项目物料</h1>
          <p>材料可归属 Project、Stage 和 Chat；Agent 输入由用户逐次选择。</p>
        </div>
        <Button
          variant="primary"
          icon="plus"
          onClick={() =>
            dispatch({
              type: "patch",
              patch: { dialog: { kind: "add-material" } },
            })
          }
        >
          添加物料
        </Button>
      </div>
      <SearchInput />
      <div className="material-grid">
        {materials.map((item) => (
          <MaterialCard key={item.id} material={item} />
        ))}
        {!materials.length && (
          <EmptyState
            title="没有匹配物料"
            description="调整搜索条件或添加新的物料引用。"
          />
        )}
      </div>
    </section>
  );
}

export function MembersPage() {
  return (
    <section className="page">
      <div className="page-heading">
        <div className="eyebrow">PROJECT TEAM</div>
        <h1>项目成员</h1>
        <p>
          团队通过 Git / Figma 共享成果和决策引用；各自使用自己的 Agent 登录。
        </p>
      </div>
      <div className="members-grid">
        {[
          {
            name: "Yawei Wang",
            role: "项目负责人",
            job: "开发 · 产品分析",
            initials: "YW",
            color: "blue",
          },
          {
            name: "Li Chen",
            role: "成员",
            job: "交互 · 视觉设计",
            initials: "LC",
            color: "purple",
          },
          {
            name: "Ming Wei",
            role: "成员",
            job: "验收 · 测试",
            initials: "MW",
            color: "green",
          },
        ].map((person) => (
          <article className="member-card" key={person.name}>
            <Avatar initials={person.initials} color={person.color} />
            <h2>{person.name}</h2>
            <Badge>{person.role}</Badge>
            <p>{person.job}</p>
            <small>Microsoft Entra ID · 示例用户</small>
          </article>
        ))}
      </div>
      <div className="settings-card">
        <h2>协作边界</h2>
        <p className="helper">
          没有中心群聊服务器。每个 Chat
          默认本机私有；用户明确发布成果或通知后，通过已配置的 Git / Figma
          来源共享。
        </p>
      </div>
    </section>
  );
}

export function InboxPage() {
  const { state, dispatch } = useApp();
  const items = state.inbox.filter(
    (item) => item.projectId === state.activeProjectId,
  );
  return (
    <section className="page">
      <div className="page-heading">
        <div className="eyebrow">YOUR INBOX</div>
        <h1>待我处理</h1>
        <p>从仓库交接记录整理待办，确认输入后在自己的本机 Chat 中继续。</p>
      </div>
      {items.map((item) => (
        <article className="inbox-card" key={item.id}>
          <div className="row-between">
            <Badge tone={item.accepted ? "green" : "amber"}>
              {item.accepted ? "已接收" : "成果交接"}
            </Badge>
            <small>{item.from} · Git 交接记录</small>
          </div>
          <h2>{item.title}</h2>
          <p>建议用于 {stageLabel(item.stage)}。仅带入下方明确选定的成果。</p>
          {item.inputs.map((id) => {
            const material = state.materials.find((entry) => entry.id === id);
            return material && <MaterialRow key={id} material={material} />;
          })}
          <div className="card-actions">
            <Button
              onClick={() =>
                dispatch({
                  type: "patch",
                  patch: {
                    dialog: { kind: "material-detail", id: item.inputs[0] },
                  },
                })
              }
            >
              查看成果
            </Button>
            <Button
              variant="primary"
              onClick={() =>
                dispatch({
                  type: "patch",
                  patch: { dialog: { kind: "accept-handoff", id: item.id } },
                })
              }
            >
              {item.accepted ? "打开接续 Chat" : "接收并新建 Chat"}
            </Button>
          </div>
        </article>
      ))}
      {!items.length && (
        <EmptyState
          title="当前没有交接"
          description="成果由同事明确分享并同步后，会出现在这里。"
        />
      )}
    </section>
  );
}

export function ProjectSyncPage() {
  const { state, dispatch } = useApp();
  const project = state.projects.find(
    (item) => item.id === state.activeProjectId,
  )!;
  const files = state.projectFiles;
  const shared = JSON.stringify(
    {
      schemaVersion: 1,
      id: project.id,
      name: project.name,
      description: project.description,
      repo: project.repo || null,
      figma: project.figma || "",
      stageSources: project.stageSources,
    },
    null,
    2,
  );
  return (
    <section className="page">
      <div className="page-heading">
        <div className="eyebrow">SOURCE-NATIVE SYNC</div>
        <h1>配置与同步</h1>
        <p>使用现有 Git 与 Figma 协作；检查、预览与实际同步保持明确分开。</p>
      </div>
      <div className="settings-card">
        <div className="row-between">
          <h2>Project 来源</h2>
          <Button
            onClick={() =>
              dispatch({
                type: "patch",
                patch: { dialog: { kind: "project-edit" } },
              })
            }
          >
            编辑来源
          </Button>
        </div>
        <dl className="detail-list">
          <dt>Git Repo</dt>
          <dd>{project.repo?.remote || "未配置"}</dd>
          <dt>Branch</dt>
          <dd>{project.repo?.branch || "未配置"}</dd>
          <dt>资料目录</dt>
          <dd>{project.repo?.root || "未配置"}</dd>
          <dt>Figma</dt>
          <dd>{project.figma || "未配置"}</dd>
        </dl>
        <div className="card-actions">
          <Button
            onClick={() =>
              dispatch({
                type: "patch",
                patch: {
                  toast: "已演示检查 Git / Figma 来源更新；Chat 输入未改变。",
                },
              })
            }
          >
            检查来源更新
          </Button>
          <Button
            onClick={() =>
              dispatch({
                type: "patch",
                patch: { dialog: { kind: "project-import" } },
              })
            }
          >
            导入 Project 配置
          </Button>
        </div>
      </div>
      <div className="section-heading">
        <h2>本机待提交文件草稿</h2>
        <span>{files.length} 项</span>
      </div>
      {files.map((file) => (
        <article className="settings-card" key={file.id}>
          <div className="row-between">
            <strong>{file.title}</strong>
            <Badge tone="amber">本机草稿</Badge>
          </div>
          <code>{file.path}</code>
          <pre className="document-preview">{file.content}</pre>
          <div className="card-actions">
            <Button
              onClick={() =>
                dispatch({
                  type: "patch",
                  patch: { toast: "已演示提交草稿；未运行 git。" },
                })
              }
            >
              标记为已同步（演示）
            </Button>
            <Button
              onClick={() =>
                dispatch({
                  type: "patch",
                  patch: {
                    projectFiles: files.filter((item) => item.id !== file.id),
                  },
                })
              }
            >
              移除草稿
            </Button>
          </div>
        </article>
      ))}
      {!files.length && (
        <div className="settings-card">
          <p className="empty-small">
            暂无草稿。发布阶段成果后，可先在这里预览再同步。
          </p>
        </div>
      )}
      <div className="settings-card">
        <div className="row-between">
          <h2>可移植 Project 配置</h2>
          <Button
            onClick={() =>
              navigator.clipboard?.writeText(shared).then(() =>
                dispatch({
                  type: "patch",
                  patch: { toast: "配置 JSON 已复制。" },
                }),
              )
            }
          >
            复制 JSON
          </Button>
        </div>
        <pre className="document-preview">{shared}</pre>
        <p className="helper">
          不包含本机路径、私有 Chat、Providers 或登录凭据。
        </p>
      </div>
    </section>
  );
}

function ProjectSummary() {
  const { state } = useApp();
  const project = state.projects.find(
    (item) => item.id === state.activeProjectId,
  )!;
  return (
    <div className="summary-grid">
      <article>
        <span>阶段</span>
        <strong>06</strong>
        <small>独立推进</small>
      </article>
      <article>
        <span>活跃 Chat</span>
        <strong>
          {
            state.chats.filter(
              (chat) => chat.projectId === project.id && !chat.archived,
            ).length
          }
        </strong>
        <small>本机私有</small>
      </article>
      <article>
        <span>项目物料</span>
        <strong>
          {
            state.materials.filter((item) => item.projectId === project.id)
              .length
          }
        </strong>
        <small>Git / Figma 引用</small>
      </article>
    </div>
  );
}

function SearchInput() {
  const { state, dispatch } = useApp();
  return (
    <div className="filter-bar">
      <label className="search-field">
        <Icon name="search" />
        <input
          aria-label="搜索物料"
          value={state.search}
          onChange={(event) =>
            dispatch({ type: "patch", patch: { search: event.target.value } })
          }
          placeholder="搜索物料"
        />
      </label>
    </div>
  );
}

function MaterialRow({ material }: { material: Material }) {
  const { dispatch } = useApp();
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
        <Icon
          name={
            material.type === "Figma"
              ? "grid"
              : material.type === "Git Repo"
                ? "branch"
                : "file"
          }
        />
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
function MaterialCard({ material }: { material: Material }) {
  const { dispatch } = useApp();
  return (
    <button
      className="material-card"
      onClick={() =>
        dispatch({
          type: "patch",
          patch: { dialog: { kind: "material-detail", id: material.id } },
        })
      }
    >
      <div className="row-between">
        <Badge>{material.type}</Badge>
        <span>{material.version}</span>
      </div>
      <h3>{material.name}</h3>
      <p>{material.description}</p>
      <div className="material-card-meta">
        <span>
          {material.stage ? stageLabel(material.stage) : "未指定阶段"}
        </span>
        <span>{material.owner}</span>
      </div>
    </button>
  );
}
