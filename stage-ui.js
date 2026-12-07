import { STAGE_SKILLS, stageMaterials, stageSources } from "./stage-capabilities.js";
import { validateProject, queueProjectFile, stageDirectory } from "./project-state.js";

export function createStageUI(ctx) {
  const { state, project, stages, stageHints, esc, icon, button, badge, materialRow,
    materialCards, testingSummary, showModal, closeModal, persist, render, toast } = ctx;
  const prefs = () => state.stagePreferences[`${project().id}:${state.stage}`] || {};
  function page() {
    const n = state.stage, p = project(), sources = stageSources(p, n), pref = prefs();
    const ms = stageMaterials(state.materials, p.id, n);
    const chats = state.chats.filter((c) => c.projectId === p.id && c.stage === n && !c.archived);
    const notes = state.notifications.filter((x) => x.projectId === p.id && x.stage === n);
    return `<section class="page"><div class="page-heading row-between"><div><div class="eyebrow">PHASE ${String(n).padStart(2, "0")} / ${esc(p.name)}</div><h1>${stages[n - 1]}</h1><p>${stageHints[n - 1]} · 独立推进，成果按需引用。</p></div>${button(icon("plus") + " 新建 Chat", "new", "primary", `data-stage="${n}"`)}</div><div class="stage-page-tabs" role="group" aria-label="阶段页面">${["概览", "物料管理"].map((name, i) => button(name, "stage-tab", state.stageTab === i ? "selected" : "", `data-tab="${i}" aria-pressed="${state.stageTab === i}"`)).join("")}</div>${state.stageTab === 1 ? `<div class="section-heading"><h2>本阶段物料 · ${ms.length}</h2>${button("添加物料", "add-material")}</div><p class="helper">按 Stage 归属筛选，包含同时关联 Chat / Project 的物料。关联不会自动带入 Agent。</p><div class="filter-bar"><label class="search-field">${icon("search")}<input id="material-search" aria-label="搜索阶段物料" placeholder="搜索阶段物料" value="${esc(state.query)}"></label></div><div class="material-grid" id="material-results">${materialCards(ms)}</div>` : `${n === 6 ? testingSummary() : ""}<div class="sync-source-grid"><article class="settings-card"><div class="row-between"><h2>来源与定时同步</h2>${button("配置", "stage-config")}</div><p>Git：${esc(sources.remote || "未配置")}</p><p>Folder：${esc(sources.folder || "整个仓库")}</p><p>Figma：${esc(sources.figma || "未配置")}</p><p>${pref.interval ? `每 ${pref.interval} 分钟检查（演示设置）` : "手动检查"} · ${pref.lastChecked ? "最近演示检查 " + new Date(pref.lastChecked).toLocaleTimeString("zh-CN") : "尚未检查"}</p>${button("检查更新（演示）", "stage-check", "", sources.remote || sources.figma ? "" : "disabled")}<p class="helper">只发现来源变更，不提交、不推送、不替换当前 Chat 输入。原型未运行后台同步。</p></article><article class="settings-card"><div class="row-between"><h2>阶段 Skills</h2>${badge(pref.skillsPrepared ? "已演示准备" : "启动前自动准备")}</div><p>共享位置：<code>.agents/skills/</code></p>${STAGE_SKILLS[n - 1].map((s) => `<div class="stage-skill"><code>${s}</code></div>`).join("")}<p class="helper">按任务调用适用 Skill；Claude 使用 .claude/skills 兼容副本。原型不写入文件、不安装插件。</p>${button("演示准备 Skills", "stage-skills")}</article></div><div class="section-heading"><h2>本阶段 Chat · ${chats.length}</h2></div><div class="settings-card">${chats.map((c) => `<div class="stage-chat-row">${button(icon("message") + " " + esc(c.title), "chat", "", `data-id="${c.id}"`)}${badge("本机私有")}</div>`).join("") || '<p class="empty-small">还没有 Chat，可以随时开始。</p>'}</div><div class="section-heading"><h2>阶段物料 · ${ms.length}</h2>${button("管理物料", "stage-tab", "", 'data-tab="1"')}</div><div class="settings-card">${ms.slice(0, 4).map(materialRow).join("") || '<p class="empty-small">添加参考资料，或从 Chat 整理阶段成果。</p>'}</div><div class="section-heading"><h2>成果通知</h2>${button(icon("bell") + " 发出通知 / @同事", "stage-notify", "", ms.length ? "" : "disabled")}</div><div class="settings-card"><p class="helper">手动选择成果和收件人，生成 Git 通知记录。提交并同步后由收件人的客户端提醒，不要求对方进入下一阶段。</p>${notes.map((x) => `<article class="stage-notification"><strong>${esc(x.title)}</strong><p>@${x.recipients.map(esc).join(" · @")}</p>${badge(x.syncState === "local-draft" ? "待提交草稿" : "已模拟同步")}</article>`).join("") || '<p class="empty-small">尚未发出成果通知。</p>'}</div>`}</section>`;
  }
  function config() {
    const source = stageSources(project(), state.stage);
    showModal("阶段来源与同步", `<form data-form="stage-config"><p class="helper">默认沿用 Project 来源；此处可为本阶段指定仓库 / folder 与 Figma。来源引用可共享，定时间隔仅保存到本机。</p><label class="field">Git 仓库（可选）<input name="remote" value="${esc(source.remote)}" placeholder="git@devtopia.company:team/product.git"></label><label class="field">仓库内 folder（可选）<input name="folder" value="${esc(source.folder)}" placeholder="docs/agentic/stage-01"></label><label class="field">Figma 链接（可选）<input name="figma" value="${esc(source.figma)}" placeholder="https://www.figma.com/design/…"></label><label class="field">本机自动检查间隔<select name="interval">${[0, 5, 15, 30, 60].map((v) => `<option value="${v}" ${Number(prefs().interval || 0) === v ? "selected" : ""}>${v ? `每 ${v} 分钟` : "关闭 · 手动检查"}</option>`).join("")}</select></label><p class="helper">应用 / 执行环境在线时检查；设备休眠、断网时暂停。Figma 检查节点与版本引用，不复制整份设计。</p><p id="stage-error" role="alert" class="inline-error"></p><div class="modal-actions">${button("取消", "close")}<button class="btn primary">保存设置（演示）</button></div></form>`);
  }
  function notify() {
    const ms = stageMaterials(state.materials, project().id, state.stage);
    showModal("发出成果通知", `<form data-form="stage-notify"><label class="field">通知摘要<input name="title" required placeholder="例如：重试测试用例已更新，请帮忙审阅"></label><fieldset class="choice-list"><legend>选择要分享的物料版本</legend>${ms.map((m) => `<label class="choice"><input type="checkbox" name="material" value="${m.id}"><span>${esc(m.name)}<small>${esc(m.version)}</small></span></label>`).join("")}</fieldset><fieldset class="choice-list"><legend>@同事（示例成员）</legend>${["Li Chen", "Ming Wei", "Yawei Wang"].map((name) => `<label class="choice"><input name="person" type="checkbox" value="${name}"><span>@${name}</span></label>`).join("")}</fieldset><p class="helper">只分享所选物料和摘要，不分享私有 Chat 历史。当前仅生成文件草稿，不发送真实消息。</p><p id="stage-error" role="alert" class="inline-error"></p><div class="modal-actions">${button("取消", "close")}<button class="btn primary">生成通知草稿</button></div></form>`);
  }
  function action(a, b) {
    if (a === "stage") {
      state.stage = Number(b.dataset.stage); state.stageTab = 0; state.query = "";
      state.view = "stage"; state.mobile = false; render(); return true;
    }
    if (a === "stage-tab") { state.stageTab = Number(b.dataset.tab); state.query = ""; render(); return true; }
    if (a === "stage-config") { config(); return true; }
    if (a === "stage-notify") { notify(); return true; }
    if (a === "stage-check" || a === "stage-skills") {
      const pref = (state.stagePreferences[`${project().id}:${state.stage}`] ||= {});
      if (a === "stage-check") pref.lastChecked = Date.now(); else pref.skillsPrepared = true;
      persist(); render(); toast(a === "stage-check" ? "已演示检查来源；当前 Chat 输入保持不变。" : "已演示准备阶段 Skills；未修改真实目录。"); return true;
    }
    return false;
  }
  function submit(f, data) {
    if (!["stage-config", "stage-notify"].includes(f.dataset.form)) return false;
    const p = project(), n = state.stage;
    let issue = "";
    if (f.dataset.form === "stage-config") {
      const source = Object.fromEntries(["remote", "folder", "figma"].map((key) => [key, String(data.get(key) || "").trim()]));
      issue = validateProject({ name: p.name, figma: source.figma, repo: source.remote ? { remote: source.remote, branch: "main", root: source.folder || "docs/agentic" } : null });
      if (!issue && source.folder) issue = validateProject({ name: p.name, layout: { artifactRoot: source.folder } });
      if (!issue) {
        (p.stageSources ||= {})[n] = source;
        state.stagePreferences[`${p.id}:${n}`] = { ...prefs(), interval: Number(data.get("interval")) };
      }
    } else {
      const inputs = data.getAll("material"), recipients = data.getAll("person"), title = String(data.get("title") || "").trim();
      if (!title || !inputs.length || !recipients.length) issue = "请填写摘要，并选择至少一项物料和一位同事。";
      if (!issue) {
        const note = { id: crypto.randomUUID(), projectId: p.id, stage: n, title, inputs, recipients, from: "Yawei Wang", createdAt: new Date().toISOString(), syncState: "local-draft" };
        state.notifications.unshift(note);
        queueProjectFile(state, p.id, { path: stageDirectory(p, 0).replace(/\/project$/, "/notifications") + "/" + note.id + ".json", kind: "成果通知", content: JSON.stringify(note, null, 2) });
      }
    }
    if (issue) { const el = document.getElementById("stage-error"); el.textContent = issue; el.tabIndex = -1; el.focus(); return true; }
    closeModal(); persist(); render(); toast(f.dataset.form === "stage-config" ? "已保存阶段来源与本机同步偏好；原型未启动后台任务。" : "通知草稿已生成，请到 Project 同步中预览。未发送消息。"); return true;
  }
  return { page, action, submit };
}
