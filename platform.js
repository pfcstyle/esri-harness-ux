import {
  providersFor,
  executionIssue,
  settleChat,
  switchEnvironment,
  nextRun,
  createScheduledChat,
  validHttpUrl,
} from "./platform-state.js";

// UI-only adapters. These flows intentionally never contact external hosts or execute commands.
export function createPlatformUI(ctx) {
  const {
    state,
    devicePage,
    current,
    project,
    projectName,
    esc,
    icon,
    button,
    badge,
    material,
    stageLabel,
    showModal,
    closeModal,
    persist,
    render,
    toast,
    openChat,
  } = ctx;
  const environment = (id) => state.environments.find((e) => e.id === id);
  const provider = (id) => state.providers.find((p) => p.id === id);
  const uid = (prefix) => prefix + "-" + crypto.randomUUID();
  const dateLabel = (value) =>
    value
      ? new Date(value).toLocaleString("zh-CN", {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "无后续时间";
  const typeLabel = (type) =>
    ({ local: "本机", lan: "局域网", ssh: "SSH" })[type];
  const save = (text) => {
    closeModal();
    persist();
    render();
    if (text) toast(text);
  };
  const envOptions = (id) =>
    state.environments
      .map(
        (e) =>
          `<option value="${e.id}" ${e.id === id ? "selected" : ""}>${esc(e.name)}${e.connected ? "" : " · 未连接"}</option>`,
      )
      .join("");
  const providerOptions = (env, id) => {
    const ps = providersFor(state, env);
    return `${!ps.some((p) => p.id === id) ? '<option value="">选择 Provider</option>' : ""}${ps.map((p) => `<option value="${p.id}" ${p.id === id ? "selected" : ""}>${esc(p.name)} · ${esc(p.model)}</option>`).join("")}`;
  };
  const pageHeading = (label, title, desc, action = "") =>
    `<div class="page-heading row-between"><div><div class="eyebrow">${label}</div><h1>${title}</h1><p>${desc}</p></div>${action}</div>`;
  const note = (text) =>
    `<div class="info-block">${icon("info")}<p>${text}</p></div>`;

  const settingsSections = [
    ["settings", "Providers", "settings"],
    ["environments", "连接环境", "network"],
    ["schedules", "定时任务", "clock"],
    ["browser-settings", "Browser / BrowserUse", "browser"],
    ["devices", "Devices / 测试套件", "phone"],
    ["runner-settings", "本机与休眠", "laptop"],
    ["archived", "已归档 Chat", "archive"],
  ];
  function browserSettingsView() {
    const chats = state.chats.filter(
      (c) => !c.archived && (c.browserUrl || c.id === current().id),
    );
    return `<section class="page">${pageHeading("BROWSER & BROWSERUSE", "Browser / BrowserUse", "在这里管理浏览器会话与控制授权，再回到 Chat 使用。")}<div class="settings-list">${chats.map((c) => `<article class="settings-card"><div class="row-between"><div><h2>${esc(c.title)}</h2><p>${esc(environment(c.environment)?.name)} · ${esc(c.browserUrl || "http://localhost:3000/publish")}</p></div>${badge(c.browserGranted ? "已授权（演示）" : "由用户控制")}</div><div class="settings-card-footer"><span class="helper">授权仅限这条 Chat；切换环境或地址会撤销</span><div class="row">${button("打开 Chat 浏览器", "settings-browser-open", "primary", `data-id="${c.id}"`)}${c.browserGranted ? button("收回控制权", "settings-browser-revoke", "", `data-id="${c.id}"`) : ""}</div></div></article>`).join("") || '<div class="empty-state">先创建或恢复一条 Chat，再使用浏览器。</div>'}</div>${note("会话、页面和控制状态均为模拟，不会操作真实浏览器。")}</section>`;
  }
  function runnerSettingsView() {
    return `<section class="page">${pageHeading("LOCAL DEVICE", "本机与休眠", "个人执行环境与运行期间的电源偏好。")}<div class="settings-card"><h2>本机 Runner</h2><p>YW-MBP-16 · 演示连接状态</p><label class="choice"><input id="awake" type="checkbox" ${state.awake ? "checked" : ""}><span><strong>运行期间阻止自动闲置休眠</strong><small>只保存原型偏好，不修改系统电源策略。</small></span></label><div class="row sync-actions">${button("管理执行环境", "environments")}${button("管理 Providers", "settings")}</div></div></section>`;
  }
  function settingsView() {
    const key = state.view === "providers" ? "settings" : state.view;
    const pages = {
      devices: devicePage,
      settings: providersView,
      environments: environmentsView,
      schedules: schedulesView,
      "browser-settings": browserSettingsView,
      "runner-settings": runnerSettingsView,
      archived: archivedView,
    };
    return `<div class="settings-shell"><nav class="settings-navigation" aria-label="Settings 分类"><h2>Settings</h2>${settingsSections.map(([id, label, glyph]) => `<button data-action="${id}" ${id === key ? 'aria-current="page"' : ""}>${icon(glyph, 15)}${label}</button>`).join("")}</nav><div class="settings-content">${pages[key]()}</div></div>`;
  }
  function archivedView() {
    const chats = state.chats.filter((c) => c.archived);
    return `<section class="page">${pageHeading("SETTLED CHATS", "已归档的 Chat", "收起已完成或暂不继续的对话。历史、输入与物料仍保留。")}<div class="settings-list">${chats.map((c) => `<article class="settings-card row-between"><div><h2>${esc(c.title)}</h2><p>${c.project ? esc(projectName(c.projectId)) + " · " + stageLabel(c.stage) : "独立 Chat"} · ${c.harness}</p></div><div class="row">${button("查看", "chat", "", `data-id="${c.id}"`)}${button("恢复", "restore-chat", "primary", `data-id="${c.id}"`)}</div></article>`).join("") || '<div class="empty-state"><h2>还没有归档的 Chat</h2><p>可以在对话标题旁选择“归档”。</p></div>'}</div></section>`;
  }
  function environmentsView() {
    return `<section class="page">${pageHeading("ENVIRONMENTS", "执行环境", "在本机、公司局域网服务和 SSH 开发机之间切换。", button(icon("plus") + " 添加环境", "environment-new", "primary"))}<div class="settings-card lan-settings"><div class="row-between"><div><h2>本机的局域网访问</h2><p>允许公司网络中的 Web、桌面及移动客户端访问本机执行环境；项目资料仍通过 Git / Figma 同步。</p></div><label class="choice compact-choice"><input id="lan-enabled" type="checkbox" ${state.lan.enabled ? "checked" : ""}><span>允许访问（演示）</span></label></div><div class="address-bar"><code>${esc(state.lan.address)}</code>${badge(state.lan.enabled ? "演示：已开启" : "未开启")}${button("设置", "lan-settings")}</div><p class="helper">仅模拟配置，不会启动监听、开放端口或改变防火墙。客户端连接仍需身份验证。</p></div><div class="settings-list">${state.environments.map((e) => `<article class="settings-card"><div class="row-between"><div class="row"><span class="file-symbol">${icon(e.type === "local" ? "laptop" : e.type === "ssh" ? "terminal" : "network")}</span><div><h2>${esc(e.name)}</h2><p>${typeLabel(e.type)} · ${esc(e.type === "ssh" ? e.user + "@" : "")}${esc(e.address)}${e.type === "ssh" ? ":" + esc(e.port) : ""}</p></div></div>${badge(e.connected ? "演示：已连接" : "未连接", e.connected ? "green" : "")}</div><div class="settings-card-footer"><span class="helper">${state.providers.filter((p) => p.environment === e.id).length} 个 Provider · ${state.chats.filter((c) => c.environment === e.id && !c.archived).length} 条活跃 Chat</span><div class="row">${e.type !== "local" ? button("编辑", "environment-edit", "", `data-id="${e.id}"`) : button("本机设置", "runner")}${e.type !== "local" ? button(e.connected ? "断开" : "模拟连接", "environment-connect", e.connected ? "" : "primary", `data-id="${e.id}"`) : ""}</div></div></article>`).join("")}</div>${note("远程环境是你自己的开发机或已有服务，不是公司托管 Runner pool。每个环境独立配置 Harness 与凭据；切换环境不会复制本机代码或供应商会话。")}</section>`;
  }
  function providersView() {
    return `<section class="page">${pageHeading("PROVIDERS", "Providers", "管理各执行环境中的 Harness 及模型配置。", button(icon("plus") + " 添加 Provider", "provider-new", "primary"))}<div class="settings-list">${state.providers.map((p) => `<article class="settings-card"><div class="row-between"><div class="row"><span class="provider-logo">${p.harness === "Codex" ? "✦" : p.harness === "Claude" ? "✳" : "◈"}</span><div><h2>${esc(p.name)}</h2><p>${esc(p.harness)} · ${esc(p.model)}</p><p>${esc(environment(p.environment)?.name || "环境已移除")} · 使用个人 CLI 登录 / 配置</p></div></div>${badge(p.enabled ? "已启用（演示）" : "已停用", p.enabled ? "green" : "")}</div><div class="settings-card-footer"><span class="helper">不托管账号，不代为登录</span><div class="row">${button("配置", "provider-edit", "", `data-id="${p.id}"`)}${button(p.enabled ? "停用" : "启用", "provider-toggle", "", `data-id="${p.id}"`)}${button("移除", "provider-remove", "text-button", `data-id="${p.id}"`)}</div></div></article>`).join("") || '<div class="empty-state">尚未配置 Provider，先添加一个。</div>'}</div>${note("模型名称是本地配置标签。实际登录、模型与凭据仍在各 Harness 中手动管理；此原型不会检测 CLI、读取密钥或验证模型可用性。")}</section>`;
  }
  function schedulesView() {
    return `<section class="page">${pageHeading("SCHEDULED TASKS", "定时任务", "把重复工作保存为任务，每次在新的 Chat 中执行。", button(icon("plus") + " 创建定时任务", "schedule-new", "primary"))}${note("原型仅保存任务配置，不会在后台计时或执行。下次时间按当前设备时区 " + Intl.DateTimeFormat().resolvedOptions().timeZone + " 计算；可以手动“演示运行”查看结果。")}<div class="settings-list">${
      state.schedules
        .map((t) => {
          const next = nextRun(t);
          const issue = executionIssue(state, {
            environment: t.environment,
            providerId: t.providerId,
          });
          return `<article class="settings-card"><div class="row-between"><div><h2>${esc(t.name)}</h2><p>${scheduleLabel(t)} · ${esc(environment(t.environment)?.name || "环境不可用")} · ${esc(provider(t.providerId)?.name || "Provider 已移除")}</p></div>${badge(!t.enabled ? "已暂停" : issue ? "待配置" : next ? "已启用（演示）" : "已到期", !t.enabled || issue ? "" : "green")}</div><p class="schedule-prompt">${esc(t.prompt)}</p><p class="helper">${t.project ? esc(projectName(t.projectId)) + " · " + stageLabel(t.stage) : "独立 Chat"} · ${t.inputs.length} 项指定输入 · 每次新建私有 Chat</p><p class="helper">${t.enabled && next ? "预计下次：" + dateLabel(next) : "暂无后续运行"}${t.lastRun ? " · 上次手动演示：" + dateLabel(t.lastRun) : ""}</p>${issue ? `<p class="inline-error">${issue}</p>` : ""}<div class="settings-card-footer"><span class="helper">${t.enabled ? "实际自动执行尚未接入" : "暂停后保留任务配置"}</span><div class="row">${button("编辑", "schedule-edit", "", `data-id="${t.id}"`)}${button(t.enabled ? "暂停" : "启用", "schedule-toggle", "", `data-id="${t.id}"`)}${button("演示运行", "schedule-run", "primary", `data-id="${t.id}"`)}${button("删除", "schedule-delete", "text-button", `data-id="${t.id}"`)}</div></div></article>`;
        })
        .join("") ||
      '<div class="empty-state"><span class="empty-icon">◷</span><h2>让日常工作按时开始</h2><p>例如工作日代码巡检、每日整理测试结果。任务只使用你选定的输入。</p>' +
        button("创建第一个定时任务", "schedule-new", "primary") +
        "</div>"
    }</div></section>`;
  }
  function scheduleLabel(t) {
    return t.cadence === "once"
      ? "单次 · " + dateLabel(t.once)
      : {
          daily: "每天",
          weekdays: "工作日",
          weekly:
            "每周" + ["日", "一", "二", "三", "四", "五", "六"][t.weekday],
        }[t.cadence] +
          " " +
          t.time;
  }
  function executionControls(c) {
    return `<label class="execution-select"><span class="sr-only">执行环境</span>${icon("laptop", 13)}<select id="chat-environment" aria-label="执行环境">${envOptions(c.environment)}</select></label><label class="execution-select provider-select"><span class="sr-only">选择 Harness / Provider</span><span class="agent-dot"></span><select id="harness" aria-label="选择 Harness / Provider">${providerOptions(c.environment, c.providerId)}</select></label>`;
  }
  function browserPanel(c) {
    const url = c.browserUrl || "http://localhost:3000/publish";
    return `<aside id="browser-tool" class="browser-panel" aria-label="Browser 与 BrowserUse"><div class="panel-title"><strong>Browser</strong>${button(icon("x"), "browser-close", "icon-button", 'aria-label="关闭 Browser"')}</div><div class="browser-tabs" role="group" aria-label="浏览器功能">${button("浏览器", "browser-mode", state.browserMode !== "use" ? "selected" : "", `data-mode="browse" aria-pressed="${state.browserMode !== "use"}"`)}${button("BrowserUse", "browser-mode", state.browserMode === "use" ? "selected" : "", `data-mode="use" aria-pressed="${state.browserMode === "use"}"`)}</div><p class="helper browser-env">${icon("laptop", 13)} ${esc(environment(c.environment)?.name)} · 浏览器页面为示例</p><form data-form="browser-url" class="browser-address"><label class="sr-only" for="browser-url">浏览器地址</label><input id="browser-url" name="url" type="url" value="${esc(url)}" required><button class="btn icon-button" aria-label="转到地址">${icon("arrow")}</button></form><div class="simulated-web"><div class="simulated-web-nav"><strong>GeoPlatform</strong><span>DEMO PAGE</span></div><div class="simulated-web-body"><span class="file-symbol">${icon("grid", 22)}</span><h2>发布地图服务</h2><p>用于讨论浏览器与 Agent 协同操作的页面。</p><div class="simulated-field">服务名称 <strong>City basemap</strong></div><div class="simulated-field">发布状态 ${badge(c.browserChecked ? "检查通过（演示）" : "待发布")}</div>${button("演示发布", "browser-publish", "primary full")}</div></div><div class="browser-use-section"><div class="row-between"><strong>${state.browserMode === "use" ? "BrowserUse 控制" : "浏览器会话"}</strong>${badge(c.browserGranted ? "Agent 可控制（演示）" : "由你控制", c.browserGranted ? "green" : "")}</div><p class="helper">${state.browserMode === "use" ? "允许当前 Chat 的 Agent 操作所选环境中的浏览器。授权仅限当前 Chat；切换环境或地址后重新确认。" : "在同一个工作区查看页面，再按需把控制权交给当前 Agent。"}</p><div class="row browser-actions">${button(c.browserGranted ? "收回控制权" : "授权 BrowserUse", "browser-control", c.browserGranted ? "" : "primary")}${button("演示检查页面", "browser-run", "", c.browserGranted ? "" : "disabled")}</div><p class="helper">此处不加载真实网站，也不操作你的浏览器。</p></div>${c.browserChecked ? '<div class="browser-log">' + icon("check") + " 演示检查：已识别表单、状态与发布按钮。<br>结果已返回当前 Chat。</div>" : ""}</aside>`;
  }

  function environmentModal(id) {
    const e = environment(id) || { type: "lan", port: 22 };
    showModal(
      id ? "编辑环境" : "添加环境",
      `<form data-form="environment" data-id="${id || ""}"><label class="field">名称<input name="name" value="${esc(e.name || "")}" required maxlength="80"></label><label class="field">连接方式<select name="type" id="environment-type"><option value="lan" ${e.type === "lan" ? "selected" : ""}>局域网 · 个人设备上的 Harness</option><option value="ssh" ${e.type === "ssh" ? "selected" : ""}>SSH · 远程开发机</option></select></label><label class="field"><span id="environment-address-label">${e.type === "ssh" ? "SSH 主机" : "服务地址（HTTP / HTTPS）"}</span><input name="address" value="${esc(e.address || "")}" required placeholder="${e.type === "ssh" ? "dev-linux.internal" : "http://dev-win.internal:4310"}"></label><div id="ssh-fields" ${e.type === "ssh" ? "" : "hidden"}><div class="form-columns"><label class="field">用户名<input name="user" value="${esc(e.user || "")}"></label><label class="field">SSH 端口<input name="port" type="number" min="1" max="65535" value="${esc(e.port)}"></label></div><label class="field">SSH 配置或密钥路径<input name="identity" value="${esc(e.identity || "~/.ssh/id_ed25519")}"></label></div><p class="helper">仅保存演示连接信息；不会连接主机、读取密钥或转存凭据。保存后手动模拟连接。</p><p class="inline-error" id="form-error" role="alert"></p><div class="modal-actions">${button("取消", "close")}<button class="btn primary">保存环境</button></div></form>`,
    );
  }
  function providerModal(id) {
    const p = provider(id) || {
      harness: "Codex",
      environment: "local",
      model: "使用 CLI 当前配置",
    };
    showModal(
      id ? "配置 Provider" : "添加 Provider",
      `<form data-form="provider" data-id="${id || ""}"><label class="field">显示名称<input name="name" value="${esc(p.name || "")}" required maxlength="80"></label><label class="field">Harness<select name="harness">${["Codex", "Claude", "Copilot"].map((h) => `<option ${h === p.harness ? "selected" : ""}>${h}</option>`).join("")}</select></label><label class="field">所属环境<select name="environment">${envOptions(p.environment)}</select></label><label class="field">模型配置标签<input name="model" value="${esc(p.model)}" required placeholder="使用 CLI 当前配置，或填入模型名称"></label><p class="helper">请先在对应环境手动登录 Harness / 配置模型。这里不收集账号或 API Key，也不执行登录。</p><div class="modal-actions">${button("取消", "close")}<button class="btn primary">保存配置</button></div></form>`,
    );
  }
  function scheduleModal(id) {
    const selected = current();
    const c =
      state.view === "chat" || selected.projectId === state.activeProject
        ? selected
        : {
            project: true,
            projectId: state.activeProject,
            stage: 0,
            inputs: [],
            environment: "local",
            providerId:
              state.providers.find(
                (p) => p.environment === "local" && p.enabled,
              )?.id || "",
          };
    const t = state.schedules.find((t) => t.id === id) || {
      name: "",
      environment: c.environment,
      providerId: c.providerId,
      cadence: "weekdays",
      time: "09:00",
      weekday: 1,
      prompt: "",
      inputs: [...c.inputs],
      project: c.project,
      projectId: c.projectId,
      stage: c.stage,
    };
    const ms = state.materials.filter((m) =>
      t.project
        ? (m.project && m.projectId === t.projectId) ||
          m.chats?.includes(c.id) ||
          t.inputs.includes(m.id)
        : m.chats?.includes(c.id) || t.inputs.includes(m.id),
    );
    showModal(
      id ? "编辑定时任务" : "创建定时任务",
      `<form data-form="schedule" data-id="${id || ""}" data-project="${t.project}" data-project-id="${t.projectId || ""}" data-stage="${t.stage}"><label class="field">任务名称<input name="name" value="${esc(t.name)}" placeholder="例如：工作日代码巡检" required maxlength="100"></label><label class="field">执行指令<textarea name="prompt" rows="3" required placeholder="描述每次需要 Agent 完成的工作…">${esc(t.prompt)}</textarea></label><div class="form-columns"><label class="field">执行环境<select name="environment" id="schedule-environment">${envOptions(t.environment)}</select></label><label class="field">Provider<select name="providerId" id="schedule-provider" required>${providerOptions(t.environment, t.providerId)}</select></label></div><div class="form-columns"><label class="field">重复方式<select name="cadence" id="schedule-cadence">${Object.entries(
        { once: "仅一次", daily: "每天", weekdays: "工作日", weekly: "每周" },
      )
        .map(
          ([v, n]) =>
            `<option value="${v}" ${v === t.cadence ? "selected" : ""}>${n}</option>`,
        )
        .join(
          "",
        )}</select></label><label class="field" id="schedule-time-field" ${t.cadence === "once" ? "hidden" : ""}>时间<input type="time" name="time" value="${t.time || "09:00"}"></label></div><label class="field" id="schedule-once-field" ${t.cadence === "once" ? "" : "hidden"}>日期和时间<input type="datetime-local" name="once" value="${esc(t.once || "")}"></label><label class="field" id="schedule-weekday-field" ${t.cadence === "weekly" ? "" : "hidden"}>星期<select name="weekday">${["日", "一", "二", "三", "四", "五", "六"].map((d, i) => `<option value="${i}" ${Number(t.weekday) === i ? "selected" : ""}>星期${d}</option>`).join("")}</select></label><details><summary>本次输入 · ${t.inputs.length} 项已选</summary><div class="choice-list">${ms.map((m) => `<label class="choice"><input type="checkbox" name="input" value="${m.id}" ${t.inputs.includes(m.id) ? "checked" : ""}><span>${esc(m.name)}<small>${esc(m.version)}</small></span></label>`).join("") || '<p class="helper">暂无物料可选。</p>'}</div></details><p class="helper">${t.project ? esc(projectName(t.projectId)) + " · " + stageLabel(t.stage) : "独立 Chat"} · 每次新建私有 Chat，只带入勾选的物料。时区：${Intl.DateTimeFormat().resolvedOptions().timeZone}。</p><p class="helper">保存为演示配置，不会创建真正的后台任务。</p><p class="inline-error" id="form-error" role="alert"></p><div class="modal-actions">${button("取消", "close")}<button class="btn primary">保存定时任务</button></div></form>`,
    );
  }
  function confirmModal(title, text, action, id, label) {
    showModal(
      title,
      `<p class="document-preview">${esc(text)}</p><div class="modal-actions">${button("取消", "close")}${button(label, action, "primary", `data-id="${id}"`)}</div>`,
    );
  }
  function action(a, b) {
    const c = current(),
      id = b.dataset.id;
    if (
      [
        "settings",
        "devices",
        "archived",
        "environments",
        "providers",
        "schedules",
        "browser-settings",
        "runner-settings",
      ].includes(a)
    ) {
      state.view = a;
      state.mobile = false;
      render();
      return true;
    }
    if (a === "settings-browser-open") {
      openChat(id);
      state.tool = "browser";
      state.panel = true;
      render();
      document.querySelector("#browser-url")?.focus();
      return true;
    }
    if (a === "settings-browser-revoke") {
      state.chats.find((c) => c.id === id).browserGranted = false;
      persist();
      render();
      return true;
    }
    if (a === "toggle-project") {
      state.projectExpanded = !state.projectExpanded;
      persist();
      render();
      return true;
    }
    if (a === "toggle-stage") {
      const n = b.dataset.stage;
      state.stageExpanded[n] = !state.stageExpanded[n];
      persist();
      render();
      return true;
    }
    if (a === "settle-chat") {
      const count = state.schedules.filter(
        (t) => t.sourceChat === c.id && t.enabled,
      ).length;
      confirmModal(
        "归档这条 Chat？",
        "历史和物料会保留，可随时恢复。" +
          (count ? "相关定时任务仍会按各自配置保留；可在定时任务页暂停。" : ""),
        "settle-confirm",
        c.id,
        "确认归档",
      );
      return true;
    }
    if (a === "settle-confirm") {
      const chat = state.chats.find((x) => x.id === id);
      settleChat(chat, true);
      state.view = "archived";
      save("Chat 已归档，历史与物料已保留。");
      return true;
    }
    if (a === "restore-chat") {
      settleChat(
        state.chats.find((x) => x.id === id),
        false,
      );
      persist();
      openChat(id);
      toast("Chat 已恢复。");
      return true;
    }
    if (a === "environment-new" || a === "environment-edit") {
      environmentModal(id);
      return true;
    }
    if (a === "environment-connect") {
      const e = environment(id);
      e.connected = !e.connected;
      if (!e.connected)
        state.chats
          .filter((c) => c.environment === id)
          .forEach((c) => (c.browserGranted = false));
      persist();
      render();
      toast(
        e.connected
          ? "已切换为演示连接状态，未连接真实主机。"
          : "演示连接已断开。",
      );
      return true;
    }
    if (a === "lan-settings") {
      showModal(
        "局域网访问设置",
        `<form data-form="lan"><label class="field">公司网络中的服务地址<input name="address" type="url" value="${esc(state.lan.address)}" required></label><p class="helper">用于演示桌面、网页和移动客户端的访问入口。不会自动获取 IP 或启用网络监听。</p><p class="inline-error" id="form-error" role="alert"></p><div class="modal-actions">${button("取消", "close")}<button class="btn primary">保存地址</button></div></form>`,
      );
      return true;
    }
    if (a === "provider-new" || a === "provider-edit") {
      providerModal(id);
      return true;
    }
    if (a === "provider-toggle") {
      const p = provider(id);
      p.enabled = !p.enabled;
      if (!p.enabled)
        state.chats
          .filter((c) => c.providerId === id)
          .forEach((c) => (c.browserGranted = false));
      persist();
      render();
      toast("Provider 配置状态已更新（演示）。");
      return true;
    }
    if (a === "provider-remove") {
      confirmModal(
        "移除 Provider？",
        "只移除原型中的配置引用，不会退出真实 CLI 登录或删除 Chat。使用它的 Chat 和任务需重新选择 Provider。",
        "provider-remove-confirm",
        id,
        "移除配置",
      );
      return true;
    }
    if (a === "provider-remove-confirm") {
      state.providers = state.providers.filter((p) => p.id !== id);
      state.chats
        .filter((c) => c.providerId === id)
        .forEach((c) => (c.browserGranted = false));
      save("已移除演示配置。");
      return true;
    }
    if (a === "schedule-new" || a === "schedule-edit") {
      scheduleModal(id);
      return true;
    }
    if (a === "schedule-toggle") {
      const t = state.schedules.find((t) => t.id === id);
      if (
        !t.enabled &&
        t.cadence === "once" &&
        !nextRun({ ...t, enabled: true })
      ) {
        scheduleModal(id);
        toast("请先设置未来的执行时间。");
        return true;
      }
      t.enabled = !t.enabled;
      persist();
      render();
      return true;
    }
    if (a === "schedule-delete") {
      confirmModal(
        "删除定时任务？",
        "删除本地演示任务，已创建的 Chat 会保留。",
        "schedule-delete-confirm",
        id,
        "删除任务",
      );
      return true;
    }
    if (a === "schedule-delete-confirm") {
      state.schedules = state.schedules.filter((t) => t.id !== id);
      save("已删除演示任务。");
      return true;
    }
    if (a === "schedule-run") {
      const t = state.schedules.find((t) => t.id === id),
        chat = createScheduledChat(state, t, uid("scheduled-chat"));
      if (!chat) {
        toast("环境或 Provider 不可用，请先完成配置。");
        return true;
      }
      persist();
      openChat(chat.id);
      toast("已创建演示 Chat，未执行真实任务。");
      return true;
    }
    if (a === "browser") {
      state.tool = "browser";
      state.panel = true;
      render();
      document.querySelector("#browser-url")?.focus();
      return true;
    }
    if (a === "browser-close") {
      state.panel = false;
      render();
      document.querySelector("#prompt")?.focus();
      return true;
    }
    if (a === "browser-mode") {
      state.browserMode = b.dataset.mode;
      render();
      return true;
    }
    if (a === "browser-control") {
      if (c.browserGranted) {
        c.browserGranted = false;
        persist();
        render();
        return true;
      }
      const issue = executionIssue(state, c);
      if (issue) {
        toast(issue);
        return true;
      }
      confirmModal(
        "授权当前 Chat 使用 BrowserUse",
        `环境：${environment(c.environment).name}。目标页面：${c.browserUrl || "http://localhost:3000/publish"}。允许当前 Agent 在此浏览器会话读取和操作页面；可随时收回。此原型仅模拟授权。`,
        "browser-grant",
        c.id,
        "确认授权（演示）",
      );
      return true;
    }
    if (a === "browser-grant") {
      c.browserGranted = true;
      save("BrowserUse 已授权（演示），未操作真实页面。");
      return true;
    }
    if (a === "browser-run") {
      const issue = executionIssue(state, c);
      if (issue || !c.browserGranted) {
        toast(issue || "请先授权 BrowserUse。");
        return true;
      }
      c.browserChecked = true;
      c.messages.push({
        who: "agent",
        harness: c.harness,
        text:
          "BrowserUse 演示结果：已检查 " +
          (c.browserUrl || "http://localhost:3000/publish") +
          " 的表单、发布状态和按钮。当前没有加载真实页面或调用浏览器自动化。",
      });
      persist();
      render();
      toast("演示检查结果已返回 Chat。");
      return true;
    }
    if (a === "browser-publish") {
      toast("这是浏览器示例页面，未提交真实发布请求。");
      return true;
    }
    return false;
  }
  function change(el) {
    const c = current();
    if (el.id === "chat-environment") {
      switchEnvironment(state, c, el.value);
      persist();
      render();
      toast("已切换执行环境。未复制代码、凭据或 Harness 内部会话。");
      return true;
    }
    if (el.id === "harness") {
      const p = provider(el.value);
      if (!p) return true;
      const previous = c.providerId;
      c.providerId = p.id;
      c.harness = p.harness;
      c.browserGranted = false;
      if (previous !== p.id)
        c.messages.push({
          who: "agent",
          harness: p.harness,
          text: `已切换至 ${p.name} · ${p.model}（演示）。沿用当前 Chat 中获授权的对话与已选输入，不迁移上一 Harness 的内部会话。`,
        });
      persist();
      render();
      return true;
    }
    if (el.id === "lan-enabled") {
      state.lan.enabled = el.checked;
      persist();
      toast("局域网访问设置已保存（演示），未更改实际网络服务。");
      return true;
    }
    if (el.id === "environment-type") {
      const ssh = el.value === "ssh";
      document.querySelector("#ssh-fields").hidden = !ssh;
      document.querySelector("#environment-address-label").textContent = ssh
        ? "SSH 主机"
        : "服务地址（HTTP / HTTPS）";
      return true;
    }
    if (el.id === "schedule-environment") {
      document.querySelector("#schedule-provider").innerHTML = providerOptions(
        el.value,
        "",
      );
      return true;
    }
    if (el.id === "schedule-cadence") {
      document.querySelector("#schedule-time-field").hidden =
        el.value === "once";
      document.querySelector("#schedule-once-field").hidden =
        el.value !== "once";
      document.querySelector("#schedule-weekday-field").hidden =
        el.value !== "weekly";
      return true;
    }
    return false;
  }
  function submit(f, data) {
    const kind = f.dataset.form,
      c = current();
    const error = (text) => {
      const el = f.querySelector("#form-error");
      el.textContent = text;
      el.setAttribute("tabindex", "-1");
      el.focus();
    };
    if (kind === "environment") {
      const type = data.get("type"),
        address = data.get("address").trim(),
        user = data.get("user").trim();
      if (type === "lan" && !validHttpUrl(address)) {
        error("请输入 HTTP 或 HTTPS 服务地址。");
        return true;
      }
      if (
        type === "ssh" &&
        (!user ||
          !/^[a-zA-Z0-9._-]+$/.test(user) ||
          !/^([a-zA-Z0-9._:-]+)$/.test(address))
      ) {
        error("请填写 SSH 主机名 / IP 和有效的用户名。");
        return true;
      }
      const id = f.dataset.id || uid("env"),
        existing = environment(id);
      const value = {
        id,
        type,
        name: data.get("name").trim(),
        address,
        user,
        port: Number(data.get("port") || 22),
        identity: data.get("identity").trim(),
        connected: false,
      };
      if (!value.name) return true;
      if (existing) Object.assign(existing, value);
      else state.environments.push(value);
      state.chats
        .filter((c) => c.environment === id)
        .forEach((c) => (c.browserGranted = false));
      save("环境配置已保存，尚未连接真实主机。");
      return true;
    }
    if (kind === "provider") {
      const id = f.dataset.id || uid("provider"),
        existing = provider(id),
        value = {
          id,
          name: data.get("name").trim(),
          harness: data.get("harness"),
          environment: data.get("environment"),
          model: data.get("model").trim(),
          enabled: existing?.enabled ?? true,
        };
      if (!value.name || !value.model) return true;
      if (existing) Object.assign(existing, value);
      else state.providers.push(value);
      state.chats
        .filter((c) => c.providerId === id)
        .forEach((c) => {
          c.browserGranted = false;
          if (c.environment === value.environment) c.harness = value.harness;
        });
      save("Provider 配置已保存；真实登录和模型配置仍由你在工具中完成。");
      return true;
    }
    if (kind === "lan") {
      if (!validHttpUrl(data.get("address"))) {
        error("请输入 HTTP 或 HTTPS 服务地址。");
        return true;
      }
      state.lan.address = data.get("address").trim();
      save("已更新演示服务地址。");
      return true;
    }
    if (kind === "browser-url") {
      if (c.archived) {
        toast("请先恢复 Chat。");
        return true;
      }
      if (!validHttpUrl(data.get("url"))) {
        toast("浏览器地址仅支持 HTTP 或 HTTPS。");
        return true;
      }
      c.browserUrl = data.get("url").trim();
      c.browserGranted = false;
      c.browserChecked = false;
      persist();
      render();
      toast("地址已更新；页面为模拟内容，未访问目标地址。");
      return true;
    }
    if (kind === "schedule") {
      const cadence = data.get("cadence"),
        id = f.dataset.id || uid("schedule"),
        existing = state.schedules.find((t) => t.id === id);
      if (!data.get("name").trim() || !data.get("prompt").trim()) return true;
      const value = {
        id,
        name: data.get("name").trim(),
        prompt: data.get("prompt").trim(),
        environment: data.get("environment"),
        providerId: data.get("providerId"),
        cadence,
        time: data.get("time") || "09:00",
        once: data.get("once"),
        weekday: Number(data.get("weekday")),
        project: f.dataset.project === "true",
        projectId: f.dataset.projectId || null,
        stage: Number(f.dataset.stage),
        sourceChat: existing?.sourceChat || c.id,
        inputs: data.getAll("input"),
        enabled: existing?.enabled ?? true,
        lastRun: existing?.lastRun,
      };
      if (
        !provider(value.providerId) ||
        provider(value.providerId).environment !== value.environment
      ) {
        error("请为执行环境选择一个 Provider。");
        return true;
      }
      if (
        cadence === "once" &&
        (!value.once || !nextRun({ ...value, enabled: true }))
      ) {
        error("请选择未来的单次执行时间。");
        return true;
      }
      if (existing) Object.assign(existing, value);
      else state.schedules.push(value);
      state.view = "schedules";
      save("已保存定时任务演示配置，未创建后台任务。");
      return true;
    }
    return false;
  }
  return {
    settingsView,
    settingsViews: settingsSections.map(([id]) => id).concat("providers"),
    pages: {
      archived: archivedView,
      environments: environmentsView,
      providers: providersView,
      schedules: schedulesView,
    },
    executionControls,
    browserPanel,
    action,
    change,
    submit,
    executionIssue: (c) => executionIssue(state, c),
    environment,
  };
}
