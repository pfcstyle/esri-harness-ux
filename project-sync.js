import {
  projectConfig,
  planScaffold,
  validateProject,
  importProjectConfig,
  stageDirectory,
  queueProjectFile,
  checkProjectUpdates,
} from "./project-state.js";

export function createProjectUI(ctx) {
  const {
    state,
    current,
    project,
    esc,
    icon,
    button,
    badge,
    stages,
    stageLabel,
    showModal,
    closeModal,
    persist,
    render,
    toast,
  } = ctx;
  let draft = null,
    step = 0,
    editing = false;
  const uid = (prefix) => prefix + "-" + crypto.randomUUID();
  const sync = (p) =>
    state.projectSync[p.id] || { pending: [], pushed: [], checked: false };
  const error = (text) => {
    const el = document.querySelector("#project-error");
    el.textContent = text;
    el.tabIndex = -1;
    el.focus();
  };
  const snapshot = () => JSON.stringify(projectConfig(project()), null, 2);
  function download(name, content, type = "application/json") {
    const url = URL.createObjectURL(new Blob([content], { type })),
      a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function start(edit = false, n = 0) {
    editing = edit;
    step = n;
    draft = edit
      ? structuredClone(project())
      : {
          id: uid("project"),
          name: "",
          description: "",
          repo: { remote: "", branch: "main", root: "docs/agentic" },
          figma: "",
          localPath: "",
        };
    draft.creationMode = edit ? "existing" : "existing";
    draft.scaffold ||= {
      root: "docs/agentic",
      initGit: true,
      codeDirectories: false,
    };
    wizard();
  }
  function wizard() {
    const scaffold = draft.creationMode === "scaffold";
    const scaffoldForm = `<div class="source-heading"><span class="file-symbol">${icon("folder")}</span><div><h3>准备一个全新的项目目录</h3><p>先预览文件骨架，再确认生成。远程仓库可稍后关联。</p></div></div><label class="field">目标目录（仅本机）<input name="localPath" value="${esc(draft.localPath)}" placeholder="~/work/new-product"></label><label class="field">阶段资料目录<input name="scaffoldRoot" value="${esc(draft.scaffold.root)}"></label><label class="choice"><input type="checkbox" name="initGit" ${draft.scaffold.initGit ? "checked" : ""}><span>初始化本地 Git 仓库（演示）<small>不创建远程仓库、不提交、不推送</small></span></label><label class="choice"><input type="checkbox" name="codeDirectories" ${draft.scaffold.codeDirectories ? "checked" : ""}><span>同时准备 src / tests / prototypes 空目录<small>不预设语言、框架或依赖</small></span></label><p class="helper">项目配置、六阶段资料模板和交接目录会自动准备。原型不读取或写入真实目录。</p><div class="repo-layout">${planScaffold(
      draft,
    )
      .map((f) => `<code>${esc(f.path)}</code>`)
      .join("")}</div>`;
    const body = [
      `<div class="onboarding-intro">${icon("folder", 26)}<h3>为一个持续演进的产品建立 Project</h3><p>通过团队已有的 Git 与 Figma 同步协作信息，无需额外的中心服务。</p></div><label class="field">项目名称<input name="name" value="${esc(draft.name)}" placeholder="例如：GeoPlatform" required maxlength="80"></label><label class="field">项目说明<textarea name="description" rows="2" placeholder="团队正在维护什么产品？">${esc(draft.description)}</textarea></label><fieldset class="creation-modes"><legend>开始方式</legend><label class="choice"><input type="radio" name="creationMode" value="existing" ${!scaffold ? "checked" : ""}><span><strong>关联已有项目 / repo</strong><small>使用现有目录，也可暂不配置来源</small></span></label><label class="choice"><input type="radio" name="creationMode" value="scaffold" ${scaffold ? "checked" : ""}><span><strong>创建全新项目骨架</strong><small>准备六阶段资料、交接记录与初始项目文件</small></span></label></fieldset><div class="local-shared-note"><strong>本机保留</strong><span>私有 Chat、Harness 登录、环境与本地路径</span><strong>按需共享</strong><span>确认的阶段成果、资料引用与协作记录</span></div>`,
      scaffold
        ? scaffoldForm
        : `<p class="helper">文件类成果建议与开发代码放在同一个仓库。文档、原型代码、验收用例、阶段交接记录通过 Git 版本化。</p><label class="choice"><input id="project-repo-enabled" name="repoEnabled" type="checkbox" ${draft.repo ? "checked" : ""}><span><strong>关联开发仓库</strong><small>可跳过；以后在项目设置中配置</small></span></label><div id="project-repo-fields" ${draft.repo ? "" : "hidden"}><label class="field">Git 仓库地址<input name="remote" value="${esc(draft.repo?.remote || "")}" placeholder="git@devtopia.company:team/product.git"></label><div class="form-columns"><label class="field">协作分支<input name="branch" value="${esc(draft.repo?.branch || "main")}"></label><label class="field">阶段资料目录<input name="root" value="${esc(draft.repo?.root || "docs/agentic")}"></label></div><label class="field">本机仓库路径（仅本机）<input name="localPath" value="${esc(draft.localPath)}" placeholder="~/work/product"></label><p class="helper">Git / gh 使用你自己的配置与仓库权限。本机路径不写入共享配置；原型不会克隆或读取目录。</p><div class="repo-layout"><code>.esri-harness/project.json</code><code>${esc(draft.repo?.root || "docs/agentic")}/stage-01/ … stage-06/</code><code>${esc(draft.repo?.root || "docs/agentic")}/handoffs/</code></div></div>`,
      `<div class="source-heading"><span class="file-symbol purple">${icon("grid")}</span><div><h3>设计内容留在 Figma</h3><p>设计师继续在 Figma 中协作，Harness 保存项目 / 文件引用。</p></div></div><label class="field">Figma 项目或文件链接（可选）<input name="figma" type="url" value="${esc(draft.figma)}" placeholder="https://www.figma.com/design/…"></label><p class="helper">Figma 自身负责设计同步；各成员使用自己的访问权限。作为阶段依据时，仍需明确选择设计版本或节点。</p><div class="setup-summary"><h3>${scaffold ? "确认项目骨架" : "创建后可以继续修改"}</h3>${scaffold ? `<p>目标目录：${esc(draft.localPath)}</p><p>${planScaffold(draft).length} 个初始文件 · ${draft.scaffold.initGit ? "初始化本地 Git（演示）" : "暂不初始化 Git"}</p><p>同名文件应保留并跳过。此原型未检查磁盘，实际生成前还需检查目标目录。</p>` : ""}<p>${draft.repo ? "Git：阶段文件与协作记录通过关联仓库同步。" : "Git 未配置：文件先留本机，暂不进行团队同步。"}</p><p>Figma 未配置时，也可以先在 Chat 中开展工作。</p>${
        scaffold
          ? `<details><summary>查看即将准备的目录与文件</summary><div class="repo-layout">${planScaffold(
              draft,
            )
              .map((f) => `<code>${esc(f.path)}</code>`)
              .join("")}</div></details>`
          : ""
      }<p>新增来源不会自动上传私有 Chat，也不会替换已选输入。</p></div>`,
    ][step];
    showModal(
      editing ? "编辑项目配置" : "创建 Project",
      `<ol class="setup-steps">${["基本信息", scaffold ? "项目骨架" : "Git 仓库 · 可选", "Figma · 可选"].map((name, i) => `<li ${i === step ? 'aria-current="step"' : ""}><span>${i + 1}</span>${name}</li>`).join("")}</ol><form data-form="project-wizard">${body}<p class="inline-error" role="alert" id="project-error"></p><div class="modal-actions">${step ? button("上一步", "project-back") : button("取消", "close")}${step && !(scaffold && step === 1) ? button("此项暂不配置", "project-skip", "text-button") : ""}<button class="btn primary">${step === 2 ? (editing ? "保存配置" : scaffold ? "创建并生成骨架（演示）" : "创建 Project") : "下一步"}</button></div></form>`,
    );
    document.querySelector('#modal input:not([type="checkbox"])')?.focus();
  }
  function capture(data) {
    if (step === 0) {
      draft.name = String(data.get("name") || "").trim();
      draft.description = String(data.get("description") || "").trim();
      draft.creationMode = data.get("creationMode") || "existing";
    }
    if (step === 1 && draft.creationMode === "scaffold") {
      draft.repo = null;
      draft.localPath = String(data.get("localPath") || "").trim();
      draft.scaffold = {
        root: String(data.get("scaffoldRoot") || "")
          .trim()
          .replace(/\/$/, ""),
        initGit: !!data.get("initGit"),
        codeDirectories: !!data.get("codeDirectories"),
      };
    }
    if (step === 1 && draft.creationMode !== "scaffold") {
      draft.repo = data.get("repoEnabled")
        ? {
            remote: String(data.get("remote") || "").trim(),
            branch: String(data.get("branch") || "").trim(),
            root: String(data.get("root") || "")
              .trim()
              .replace(/\/$/, ""),
          }
        : null;
      draft.localPath = String(data.get("localPath") || "").trim();
    }
    if (step === 2) draft.figma = String(data.get("figma") || "").trim();
  }
  function scaffoldIssue() {
    if (draft.creationMode !== "scaffold") return "";
    const root = draft.scaffold.root;
    return !root ||
      root.startsWith("/") ||
      root.includes("\\") ||
      root.split("/").some((s) => ["..", ".git"].includes(s)) ||
      !/^[-\w./]+$/.test(root)
      ? "阶段资料目录必须是仓库内的相对路径。"
      : "";
  }
  function finish() {
    const issue = validateProject(draft) || scaffoldIssue();
    if (issue) {
      error(issue);
      return;
    }
    if (draft.creationMode === "scaffold" && !draft.localPath) {
      error("请选择全新项目的目标目录。");
      return;
    }
    const existing = state.projects.find((p) => p.id === draft.id);
    if (existing) Object.assign(existing, draft);
    else state.projects.push(draft);
    if (!editing && draft.creationMode === "scaffold") {
      const existingPaths = sync(draft).pending.map((f) => f.path);
      for (const file of planScaffold(draft, existingPaths))
        if (file.action === "create") queueProjectFile(state, draft.id, file);
      draft.scaffold.generated = true;
    }
    state.activeProject = draft.id;
    state.projectExpanded = true;
    state.view = "project-sync";
    state.mobile = false;
    closeModal();
    persist();
    render();
    toast("项目配置已保存在本机。仓库或设计关联不会自动上传内容。");
  }
  function summary() {
    const p = project(),
      s = sync(p);
    return `<div class="sync-overview"><div class="row-between"><div><strong>${icon("branch")} Git + Figma 协作</strong><p>阶段文件走仓库，设计留在 Figma；私有 Chat 保存在本机。</p></div>${button("配置与同步", "project-sync")}</div><div class="sync-source-chips">${badge(p.repo ? "Git 已关联 · " + p.repo.branch : "Git 尚未配置", p.repo ? "green" : "")}${badge(p.figma ? "Figma 已关联" : "Figma 尚未配置")}${s.pending.length ? badge(s.pending.length + " 项本地待同步", "amber") : ""}</div></div>`;
  }
  function page() {
    const p = project(),
      s = sync(p);
    return `<section class="page"><div class="page-heading row-between"><div><div class="eyebrow">PROJECT SOURCES & SYNC</div><h1>${esc(p.name)} · 配置与同步</h1><p>沿用团队已有的软件共享信息，不依赖 Harness 中心服务器。</p></div>${button("编辑项目配置", "project-edit", "primary")}</div>${p.scaffold?.generated ? `<div class="settings-card scaffold-status"><h2>项目骨架已准备（演示）</h2><p>${esc(p.localPath)} · ${planScaffold(p).length} 个初始文件</p><p class="helper">文件草稿在下方预览；未写入磁盘或执行 git init。稍后关联远程仓库即可讨论同步。</p></div>` : ""}<div class="sync-source-grid"><article class="settings-card"><div class="row-between"><div class="source-heading"><span class="file-symbol">${icon("branch")}</span><h2>开发仓库与阶段文件</h2></div>${badge(p.repo ? "已关联" : "未配置", p.repo ? "green" : "")}</div><p>${p.repo ? esc(p.repo.remote) : "可关联现有开发仓库，暂不配置也能使用本地 Chat。"}</p>${p.repo ? `<dl class="detail-list"><dt>协作分支</dt><dd>${esc(p.repo.branch)}</dd><dt>阶段资料</dt><dd><code>${esc(p.repo.root)}/</code></dd><dt>本机目录</dt><dd>${esc(p.localPath || "尚未选择本机目录")}</dd></dl>` : ""}<div class="row sync-actions">${button("Git 配置", "project-edit-git")}${button("检查上游更新（演示）", "project-check", "", p.repo ? "" : "disabled")}</div><p class="helper">通过 git / gh 同步。Git 拉取后的新版本只供选择，不自动进入正在执行的 Agent。</p></article><article class="settings-card"><div class="row-between"><div class="source-heading"><span class="file-symbol purple">${icon("grid")}</span><h2>Figma 设计</h2></div>${badge(p.figma ? "已关联" : "未配置")}</div><p>${p.figma ? esc(p.figma) : "可关联一个团队 Figma 项目或文件。设计协作由 Figma 自身完成。"}</p><p class="helper">仓库保存设计链接、节点 / 版本引用和阶段决策，不复制整份设计文件。每位成员使用自己的 Figma 权限。</p><div class="row sync-actions">${button("Figma 配置", "project-edit-figma")}${p.figma ? `<a class="btn" href="${esc(p.figma)}" target="_blank" rel="noopener noreferrer">打开 Figma ${icon("external", 12)}</a>` : ""}</div></article></div>${prototypeSummary()}<div class="section-heading"><h2>阶段如何同步</h2><span>来源可改 · 输入手动确认</span></div><div class="stage-sync-table">${stages.map((name, i) => `<div><span class="stage-number">${String(i + 1).padStart(2, "0")}</span><strong>${name}</strong><span>${i === 2 ? "Figma 设计 + Git 交付说明" : i === 1 ? "Git 原型代码 / 证据 + Figma 引用" : "Git · " + stageDirectory(p, i + 1) + "/"}</span></div>`).join("")}</div><div class="section-heading"><h2>本地待同步的文件</h2>${badge(s.pending.length + " 项", "amber")}</div><div class="settings-card"><p class="helper">确认的成果、显式导出的 Chat 快照和交接记录才进入此列表。需要在实际仓库提交并推送后，同事才能获取。</p>${s.pending.map((file) => `<div class="pending-file">${icon("file", 14)}<code>${esc(file.path)}</code>${badge(file.kind || "阶段成果")}</div>`).join("") || '<p class="empty-small">没有待同步文件。可以从 Chat 中整理阶段成果。</p>'}<div class="row sync-actions">${button("预览仓库变更", "project-preview", "", s.pending.length ? "" : "disabled")}${button("演示提交并推送", "project-push", "primary", s.pending.length && p.repo ? "" : "disabled")}</div>${!p.repo ? '<p class="helper">未配置 Git：草稿继续留在本机，配置后再决定是否同步。</p>' : ""}</div><div class="section-heading"><h2>从上游获取的变更</h2><span>${s.lastChecked ? "最近检查：" + new Date(s.lastChecked).toLocaleTimeString("zh-CN") : "尚未检查"}</span></div><div class="settings-card"><p>${s.checked ? "已模拟获取产品合同 v4。当前 Chat 原有的输入版本保持不变，可在“选择输入”中明确改选。" : "检查仓库更新后，在这里查看新增或变更的资料；不会自动重跑阶段。"}</p><p class="helper">此页面所有 Git 状态均为本机演示，没有执行 fetch、pull、commit 或 push。</p></div><div class="section-heading"><h2>让同事加入同一个 Project</h2></div><div class="settings-card"><p>将 <code>.esri-harness/project.json</code> 随开发仓库提交。同事获取仓库后导入此配置，再选择自己的本机目录和工具配置。</p><p class="helper">共享配置包含稳定 Project ID、仓库与 Figma 引用。不含本机路径、私有 Chat、环境、Providers 或登录凭据。</p><div class="row sync-actions">${button("查看 / 下载共享配置", "project-export")}${button("从配置加入 Project", "project-import")}</div></div></section>`;
  }
  function prototypeSummary() {
    const p = project(),
      pt = p.prototype || { repoMode: "project", folder: "", figma: "" };
    const remote =
      pt.repoMode === "separate"
        ? pt.remote
        : pt.repoMode === "project"
          ? p.repo?.remote
          : "";
    return `<div class="settings-card prototype-sources"><div class="row-between"><h2>阶段 2 · 原型设计来源</h2>${button("配置原型来源", "prototype-config")}</div><div class="form-columns"><div><h3>可交互原型</h3><p>${remote ? esc(remote) : "未关联原型 repo"}</p><p class="helper">${pt.folder ? "Repo 内 folder：" + esc(pt.folder) : "整个 repo · 可按需指定 folder"}</p></div><div><h3>Figma Design</h3><p>${esc(pt.figma || p.figma || "未关联 Figma")}</p></div></div><p class="helper">两个来源可单独配置，也可同时使用。关联来源不会自动带入 Chat。</p></div>`;
  }
  function prototypeModal() {
    const p = project(),
      pt = p.prototype || { repoMode: "project", folder: "", figma: "" };
    showModal(
      "原型设计 · 来源配置",
      `<form data-form="prototype-config"><label class="field">可交互原型的仓库<select name="repoMode" id="prototype-repo-mode"><option value="project" ${pt.repoMode === "project" ? "selected" : ""}>使用 Project 开发 repo</option><option value="separate" ${pt.repoMode === "separate" ? "selected" : ""}>关联单独的原型 repo</option><option value="none" ${pt.repoMode === "none" ? "selected" : ""}>暂不关联</option></select></label><label class="field" id="prototype-remote-field" ${pt.repoMode === "separate" ? "" : "hidden"}>原型 repo 地址<input name="remote" value="${esc(pt.remote || "")}" placeholder="git@devtopia.company:team/prototype.git"></label><label class="field">Repo 内 folder（可选）<input name="folder" value="${esc(pt.folder || "")}" placeholder="例如 prototypes/interactive；留空表示整个 repo"></label><label class="field">Figma Design 链接（可选）<input name="figma" type="url" value="${esc(pt.figma || "")}" placeholder="留空时沿用 Project 的 Figma 关联"></label><p class="helper">可交互原型与 Figma 设计都属于原型设计。没有高保真原型的独立阶段。来源只保存引用，不克隆仓库、不创建目录或修改设计。</p><p class="inline-error" id="project-error" role="alert"></p><div class="modal-actions">${button("取消", "close")}<button class="btn primary">保存来源</button></div></form>`,
    );
  }
  function share() {
    const c = current(),
      p = project();
    showModal(
      "导出 Chat 快照",
      `<p class="helper">以下 ${c.messages.length} 条历史会进入快照，请确认内容。后续消息继续留在本机，不建立实时群聊。</p><div class="history-preview">${c.messages.map((m) => `<p><strong>${m.who === "user" ? "Yawei" : esc(m.harness || c.harness)}</strong><br>${esc(m.text)}</p>`).join("")}</div><p class="helper">${c.project ? (p.repo ? "确认后成为仓库待提交文件，只有提交并推送后同事才能获取。" : "当前未配置 Git：快照先留本机，之后再选择是否同步。") : "独立 Chat 的快照仅下载到本机，不会进入项目。"}</p><div class="modal-actions">${button("取消", "close")}${button(c.project ? "确认生成文件草稿" : "确认下载快照", "project-chat-snapshot", "primary")}</div>`,
    );
  }
  function action(a, b) {
    if (a === "prototype-config") {
      prototypeModal();
      return true;
    }
    if (a === "project-new") {
      start(false);
      return true;
    }
    if (
      a === "project-edit" ||
      a === "project-edit-git" ||
      a === "project-edit-figma"
    ) {
      start(
        true,
        a === "project-edit-git" ? 1 : a === "project-edit-figma" ? 2 : 0,
      );
      return true;
    }
    if (a === "project-back") {
      capture(
        new FormData(document.querySelector('[data-form="project-wizard"]')),
      );
      step--;
      wizard();
      return true;
    }
    if (a === "project-skip") {
      if (step === 1) {
        draft.repo = null;
        step++;
        wizard();
      } else {
        draft.figma = "";
        finish();
      }
      return true;
    }
    if (a === "project-sync") {
      state.view = "project-sync";
      state.mobile = false;
      render();
      return true;
    }
    if (a === "project-check") {
      const p = project();
      if (!p.repo) {
        toast("请先关联 Git 仓库。");
        return true;
      }
      checkProjectUpdates(state, p);
      persist();
      render();
      toast("已模拟检查仓库更新；当前 Chat 输入没有改变。");
      return true;
    }
    if (a === "project-preview") {
      showModal(
        "仓库变更预览",
        `<p class="helper">仅预览本机文件草稿，尚未写入真实仓库。</p><div class="history-preview">${sync(
          project(),
        )
          .pending.map(
            (file) =>
              `<h3><code>${esc(file.path)}</code></h3><pre>${esc(file.content || file.kind)}</pre>`,
          )
          .join(
            "",
          )}</div><div class="modal-actions">${button("关闭", "close")}</div>`,
      );
      return true;
    }
    if (a === "project-push") {
      showModal(
        "演示提交并推送",
        `<p class="document-preview">将 ${sync(project()).pending.length} 项文件草稿标记为已同步（演示）。真实产品应先审阅差异，再使用 git / gh 提交到团队约定的分支或 PR。</p><p class="helper">不会执行实际 Git 操作，也不会向其他成员发送消息。</p><div class="modal-actions">${button("取消", "close")}${button("确认模拟同步", "project-push-confirm", "primary")}</div>`,
      );
      return true;
    }
    if (a === "project-push-confirm") {
      const s = sync(project());
      s.pushed.push(...s.pending);
      s.pending = [];
      state.materials
        .filter(
          (m) => m.projectId === project().id && m.syncState === "local-draft",
        )
        .forEach((m) => (m.syncState = "pushed-demo"));
      state.inbox
        .filter(
          (i) => i.projectId === project().id && i.syncState === "local-draft",
        )
        .forEach((i) => (i.syncState = "pushed-demo"));
      state.notifications
        .filter((i) => i.projectId === project().id && i.syncState === "local-draft")
        .forEach((i) => (i.syncState = "pushed-demo"));
      closeModal();
      persist();
      render();
      toast("已模拟同步文件；未执行 Git 操作。");
      return true;
    }
    if (a === "project-export") {
      showModal(
        "共享项目配置",
        `<p class="helper">建议保存到开发仓库的 <code>.esri-harness/project.json</code>。不包含本机私有数据。</p><pre class="config-preview">${esc(snapshot())}</pre><div class="modal-actions">${button("关闭", "close")}${button("下载 project.json", "project-download", "primary")}</div>`,
      );
      return true;
    }
    if (a === "project-download") {
      download("project.json", snapshot());
      toast("共享配置已生成供下载；尚未提交到仓库。");
      return true;
    }
    if (a === "project-import") {
      showModal(
        "从仓库配置加入 Project",
        `<p class="helper">获取团队仓库后，粘贴 <code>.esri-harness/project.json</code> 内容。只导入来源配置，不导入他人的私有 Chat 或凭据。</p><form data-form="project-import"><label class="field">项目配置 JSON<textarea name="config" rows="9" required></textarea></label><label class="field">本机仓库路径（可选，仅本机）<input name="localPath" placeholder="~/work/product"></label><p class="inline-error" role="alert" id="project-error"></p><div class="modal-actions">${button("取消", "close")}<button class="btn primary">导入项目配置</button></div></form>`,
      );
      return true;
    }
    if (a === "share") {
      share();
      return true;
    }
    if (a === "project-chat-snapshot") {
      const c = current(),
        content =
          "# " +
          c.title +
          "\n\n" +
          c.messages
            .map(
              (m) =>
                "## " +
                (m.who === "user" ? "Yawei" : m.harness || c.harness) +
                "\n\n" +
                m.text,
            )
            .join("\n\n");
      if (c.project) {
        queueProjectFile(state, c.projectId, {
          path:
            stageDirectory(project(), c.stage) +
            "/chat-snapshot-" +
            c.id +
            ".md",
          kind: "Chat 快照",
          content,
        });
        c.shared = true;
        closeModal();
        persist();
        render();
        toast("快照文件草稿已生成。后续消息仍留本机。");
      } else {
        download("chat-snapshot.md", content, "text/markdown");
        closeModal();
      }
      return true;
    }
    return false;
  }
  function change(el) {
    if (el.id === "prototype-repo-mode") {
      document.querySelector("#prototype-remote-field").hidden =
        el.value !== "separate";
      return true;
    }
    if (el.id === "project-switcher") {
      state.activeProject = el.value;
      state.view = "overview";
      state.projectExpanded = true;
      persist();
      render();
      return true;
    }
    if (el.id === "project-repo-enabled") {
      document.querySelector("#project-repo-fields").hidden = !el.checked;
      return true;
    }
    return false;
  }
  function submit(f, data) {
    if (f.dataset.form === "prototype-config") {
      const pt = {
        repoMode: data.get("repoMode"),
        remote: data.get("remote").trim(),
        folder: data.get("folder").trim(),
        figma: data.get("figma").trim(),
      };
      if (pt.repoMode !== "separate") pt.remote = "";
      if (pt.repoMode === "none") pt.folder = "";
      const issue = validateProject({ ...project(), prototype: pt });
      if (issue) {
        error(issue);
        return true;
      }
      project().prototype = pt;
      closeModal();
      persist();
      render();
      toast("原型来源已更新，当前 Chat 输入保持不变。");
      return true;
    }

    if (f.dataset.form === "project-wizard") {
      capture(data);
      const issue =
        scaffoldIssue() ||
        validateProject({
          ...draft,
          repo: step >= 1 ? draft.repo : null,
          figma: step >= 2 ? draft.figma : "",
        });
      if (step === 1 && draft.creationMode === "scaffold" && !draft.localPath) {
        error("请选择全新项目的目标目录。");
        return true;
      }
      if (issue) {
        error(issue);
        return true;
      }
      if (step < 2) {
        step++;
        wizard();
      } else finish();
      return true;
    }
    if (f.dataset.form === "project-import") {
      try {
        const p = importProjectConfig(data.get("config"));
        p.localPath = data.get("localPath").trim();
        const existing = state.projects.find((x) => x.id === p.id);
        if (existing)
          Object.assign(existing, {
            ...p,
            localPath: p.localPath || existing.localPath,
          });
        else state.projects.push(p);
        state.activeProject = p.id;
        state.view = "project-sync";
        closeModal();
        persist();
        render();
        toast("已导入项目来源配置；未下载文件或设计内容。");
      } catch (e) {
        error(
          e instanceof SyntaxError
            ? "JSON 格式不正确，请检查后再导入。"
            : e.message,
        );
      }
      return true;
    }
    return false;
  }
  return {
    page,
    prototypeSummary,
    summary,
    action,
    change,
    submit,
    queue: (stage, file) =>
      queueProjectFile(state, project().id, {
        path: stageDirectory(project(), stage) + "/" + file.id + ".md",
        kind: "阶段成果",
        content: "# " + file.name + "\n\n" + file.desc,
      }),
    queueHandoff: (item) =>
      queueProjectFile(state, project().id, {
        path:
          (project().repo?.root || "docs/agentic") +
          "/handoffs/" +
          item.id +
          ".json",
        kind: "交接记录",
        content: JSON.stringify(item, null, 2),
      }),
  };
}
