import { TEST_PROFILES, suiteKey, suiteIssue, deviceControlIssue, hasDeviceGrant } from "./device-state.js";

export function createDevicesUI(ctx) {
  const { state, current, esc, icon, button, badge, showModal, closeModal, persist, render, toast } = ctx;
  const selected = (c) => state.devices.find((d) => d.id === c.deviceId && d.environment === c.environment);
  const envName = (id) => state.environments.find((e) => e.id === id)?.name || "未知环境";
  const profileName = (d) => TEST_PROFILES[d.profile].name;
  const status = (d) => suiteIssue(state, d) || (state.testSuites[suiteKey(d)]?.installed ? "套件已模拟就绪" : "套件未安装");
  const envOptions = (id) => state.environments.map((e) => `<option value="${e.id}" ${e.id === id ? "selected" : ""}>${esc(e.name)}</option>`).join("");
  function page() {
    const environment = state.testSettingsEnvironment || current().environment;
    const profiles = Object.entries(TEST_PROFILES);
    return `<section class="page"><div class="page-heading row-between"><div><div class="eyebrow">DEVICES & TEST SUITES</div><h1>Devices 与测试套件</h1><p>管理 Browser、Mobile、Desktop 的测试目标与环境依赖。</p></div>${button(icon("plus") + " 添加测试目标", "device-add", "primary")}</div><div class="info-block">${icon("info")}<p>Environment 是运行工具的主机；Device 是被测目标。安装与设备状态均为演示，不下载依赖、不启动模拟器、不控制真实设备。</p></div><div class="section-heading"><h2>测试目标 · ${state.devices.length}</h2></div><div class="settings-list">${state.devices.map((d) => `<article class="settings-card"><div class="row-between"><div><h2>${esc(d.name)}</h2><p>${profileName(d)} · ${esc(envName(d.environment))}</p><p>${esc(d.target)}</p></div>${badge(d.running ? "已模拟启动" : "未启动")}</div><p class="helper">${status(d)}</p><div class="row sync-actions">${button("编辑", "device-edit", "", `data-id="${d.id}"`)}${button(d.running ? "停止（演示）" : "启动（演示）", "device-boot", "", `data-id="${d.id}"`)}${button("测试套件", "device-install", "", `data-id="${d.id}"`)}${button("移除", "device-remove", "text-button", `data-id="${d.id}"`)}</div></article>`).join("")}</div><div class="section-heading"><h2>按环境管理测试套件</h2></div><div class="settings-card"><label class="field">执行环境<select id="test-settings-environment">${envOptions(environment)}</select></label><label class="field">执行主机系统（原型配置）<select id="test-host-platform">${[["", "待确认"], ["macos", "macOS"], ["windows", "Windows"], ["linux", "Linux"]].map(([id, label]) => `<option value="${id}" ${state.testHostPlatforms[environment] === id ? "selected" : ""}>${label}</option>`).join("")}</select></label><p class="helper">正式实现由环境检测主机系统；这里仅模拟检测结果。</p>${profiles.map(([profile, def]) => { const d = { environment, profile }; return `<div class="test-suite-row"><div><strong>${def.name}</strong><p>${def.components}</p><small>${status(d)}</small></div>${button(state.testSuites[suiteKey(d)]?.installed ? "查看套件" : "按需安装", "suite-install", "", `data-id="${profile}" data-environment="${environment}"`)}</div>`; }).join("")}</div></section>`;
  }
  function stageSummary() {
    return `<div class="section-heading"><h2>多平台 E2E Test</h2>${button("管理 Devices / 测试套件", "devices")}</div><div class="sync-source-grid"><article class="settings-card"><h2>Browser · Mobile · Desktop</h2><p>在本阶段的 Chat 中打开 Devices 侧栏，选择目标与执行环境，按需准备测试套件，再允许当前 Agent 参与测试。</p><p class="helper">Mobile 区分 Android / iOS；Desktop 根据原生或 Electron 架构选择适配器。浏览器移动仿真不等于移动 App 测试。</p></article><article class="settings-card"><h2>测试结果仍通过物料协作</h2><p>选定用例与应用版本 → 观察目标 → 执行与验证 → 收集证据 → 手动整理为阶段成果。</p><p class="helper">原型未执行真实测试。阶段 Skills 按目标平台选择，不会同时安装或运行所有套件。</p></article></div>`;
  }
  function panel(c) {
    const d = selected(c), candidates = state.devices.filter((x) => x.environment === c.environment);
    const issue = deviceControlIssue(state, c, d), grant = d && hasDeviceGrant(c, d), run = c.testRuns?.at(-1);
    return `<aside class="context-panel auxiliary-panel" id="device-panel" aria-label="Devices 侧栏"><div class="panel-title"><strong id="device-panel-title" tabindex="-1">Devices</strong>${button(icon("x"), "auxiliary-close", "icon-button", 'aria-label="关闭 Devices"')}</div><p class="helper">${esc(envName(c.environment))} · 演示</p><label class="field">测试目标<select id="chat-device"><option value="">选择 Browser / Mobile / Desktop</option>${candidates.map((x) => `<option value="${x.id}" ${d?.id === x.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label>${d ? `<p class="helper">${profileName(d)} · ${status(d)}</p><div class="device-preview ${TEST_PROFILES[d.profile].platform === "Mobile" ? "mobile-target" : ""}"><div class="device-preview-bar">${esc(d.name)}</div><div class="device-preview-screen"><span>${icon(TEST_PROFILES[d.profile].platform === "Mobile" ? "phone" : "grid", 32)}</span><h3>登录恢复路径</h3><p>${grant && run?.deviceId === d.id ? "演示：Agent 已检查恢复状态" : "设备屏幕 / 应用窗口占位"}</p><small>示例界面 · 未连接真实目标</small></div></div><div class="row sync-actions">${button("测试套件", "device-install", "", `data-id="${d.id}"`)}${button(d.running ? "停止目标" : "启动目标", "device-boot", "", `data-id="${d.id}"`)}</div><p class="helper">${issue || (grant ? "当前 Chat 的 Agent 已获模拟控制权" : "准备就绪，等待你允许 Agent 控制")}</p><div class="row sync-actions">${button(grant ? "收回 Agent 控制" : "允许 Agent 控制（演示）", "device-grant", grant ? "" : "primary", issue && !grant ? "disabled" : "")}${button("演示 Agent 测试", "device-run", "", !issue && grant ? "" : "disabled")}</div>` : '<p class="empty-small">选择目标后查看屏幕、套件状态与 Agent 控制入口。所选环境没有目标时可在 Settings 添加。</p>'}<div class="row sync-actions">${button("管理 Devices", "devices")}</div>${run ? `<div class="device-run-record"><strong>最近测试记录（演示）</strong><p>${esc(run.target)} · ${run.platform}</p><p>仅模拟完成，未验证真实应用。</p>${button("保存记录为 Chat / 阶段物料", "device-save-result", "", run.saved ? "disabled" : "")}</div>` : ""}</aside>`;
  }
  function edit(id) {
    const d = state.devices.find((x) => x.id === id) || { name: "", profile: "browser", environment: current().environment, target: "" };
    showModal(id ? "编辑测试目标" : "添加测试目标", `<form data-form="device" data-id="${id || ""}"><label class="field">名称<input name="name" required value="${esc(d.name)}"></label><label class="field">平台与测试适配器<select name="profile">${Object.entries(TEST_PROFILES).map(([key, p]) => `<option value="${key}" ${key === d.profile ? "selected" : ""}>${p.name}</option>`).join("")}</select></label><label class="field">所属执行环境<select name="environment">${envOptions(d.environment)}</select></label><label class="field">目标地址 / 设备 ID / 应用标识<input name="target" required value="${esc(d.target)}" placeholder="URL、Simulator ID、应用路径等"></label><p class="helper">当前为手动添加示例引用。正式实现需发现设备并检查实际目标和平台兼容性。</p><div class="modal-actions">${button("取消", "close")}<button class="btn primary">保存目标</button></div></form>`);
  }
  function install(device) {
    const profile = TEST_PROFILES[device.profile], issue = suiteIssue(state, device);
    showModal("按需准备测试套件", `<h3>${profile.name}</h3><p class="document-preview">执行环境：${esc(envName(device.environment))}<br>所需组件：${profile.components}</p><p class="helper">先检测已有依赖、版本和宿主条件，预览缺失项与安装计划。只安装用户选择的平台，系统 SDK 等可能需要用户自行安装。</p>${issue ? `<p class="inline-error">${issue}</p>` : ""}<p class="helper">当前仅模拟套件准备状态，不下载、不执行安装命令。准备套件不等于已验证被测应用。</p><div class="modal-actions">${button("取消", "close")}${button("确认模拟安装", "suite-install-confirm", "primary", `data-id="${device.profile}" data-environment="${device.environment}" ${issue ? "disabled" : ""}`)}</div>`);
  }
  function release(c) {
    for (const d of state.devices) if (d.leasedBy === c.id) delete d.leasedBy;
    c.deviceGrant = null;
  }
  function action(a, b) {
    const c = current(), d = state.devices.find((x) => x.id === b.dataset.id);
    if (a === "device-add" || a === "device-edit") { edit(a === "device-edit" ? b.dataset.id : null); return true; }
    if (a === "device-install" || a === "suite-install") { install(d || { profile: b.dataset.id, environment: b.dataset.environment }); return true; }
    if (a === "suite-install-confirm") {
      const target = { profile: b.dataset.id, environment: b.dataset.environment }, issue = suiteIssue(state, target);
      if (issue) { toast(issue); return true; }
      state.testSuites[suiteKey(target)] = { installed: true, simulated: true }; closeModal(); persist(); render(); toast("已模拟准备所选平台套件，未执行真实安装。"); return true;
    }
    if (a === "device-boot") {
      const issue = suiteIssue(state, d);
      if (issue) { toast(issue); return true; }
      if (d.leasedBy && d.leasedBy !== c.id) { toast("目标正在被另一条 Chat 控制，请先释放。"); return true; }
      d.running = !d.running;
      for (const chat of state.chats) if (chat.deviceGrant?.device === d.id) release(chat);
      persist(); render(); toast("已模拟切换目标状态，未启动或停止真实设备。"); return true;
    }
    if (a === "device-remove") {
      if (d.leasedBy) { toast("请先收回 Agent 控制，再移除目标。"); return true; }
      state.devices = state.devices.filter((x) => x.id !== d.id);
      for (const chat of state.chats) if (chat.deviceId === d.id) { chat.deviceId = ""; release(chat); }
      persist(); render(); return true;
    }
    if (a === "device-grant" || a === "device-run") {
      const target = selected(c), issue = deviceControlIssue(state, c, target);
      if (a === "device-grant" && hasDeviceGrant(c, target)) { release(c); persist(); render(); return true; }
      if (issue) { toast(issue); return true; }
      if (a === "device-grant") { release(c); c.deviceGrant = { device: target.id, environment: c.environment }; target.leasedBy = c.id; }
      else {
        if (!hasDeviceGrant(c, target)) { toast("请先允许当前 Agent 控制目标。"); return true; }
        (c.testRuns ||= []).push({ id: crypto.randomUUID(), deviceId: target.id, target: target.name, platform: TEST_PROFILES[target.profile].platform, environment: c.environment, inputs: [...c.inputs], simulated: true });
        c.messages.push({ who: "agent", harness: c.harness, text: `已演示在 ${target.name} 上观察登录恢复路径并整理测试记录。输入保留 ${c.inputs.length} 项指定物料。\n\n这不是实际测试结果；未控制真实目标、未生成真实截图或测试通过结论。` });
      }
      persist(); render(); return true;
    }
    if (a === "device-save-result") {
      const run = c.testRuns?.at(-1); if (!run || run.saved) return true;
      state.materials.unshift({ id: "test-record-" + run.id, name: run.target + " · 测试记录（演示）", type: "文档", version: "v1", owner: "Yawei", project: !!c.project, projectId: c.projectId || null, stage: c.project ? c.stage : 0, chats: [c.id], status: "演示记录", source: "本机测试记录 · 未发布", desc: "仅模拟完成，不能作为实际 E2E 通过证据。平台：" + run.platform + "；输入版本引用：" + run.inputs.join(", ") });
      run.saved = true; persist(); render(); toast("已保存演示记录，未生成真实测试证据或发布成果。"); return true;
    }
    return false;
  }
  function change(el) {
    if (el.id === "chat-device") { release(current()); current().deviceId = el.value; persist(); render(); document.getElementById("chat-device")?.focus(); return true; }
    if (el.id === "test-settings-environment") { state.testSettingsEnvironment = el.value; render(); return true; }
    if (el.id === "test-host-platform") { state.testHostPlatforms[state.testSettingsEnvironment || current().environment] = el.value; persist(); render(); return true; }
    if (el.id === "harness") { release(current()); return false; }
    if (el.id === "chat-environment") { release(current()); current().deviceId = ""; return false; }
    return false;
  }
  function submit(f, data) {
    if (f.dataset.form !== "device") return false;
    const d = state.devices.find((x) => x.id === f.dataset.id);
    if (d?.leasedBy) { toast("请先释放目标，再编辑连接信息。"); return true; }
    const value = { id: d?.id || crypto.randomUUID(), name: String(data.get("name")).trim(), target: String(data.get("target")).trim(), environment: data.get("environment"), profile: data.get("profile"), running: false };
    if (!value.name || !value.target) return true;
    if (d) { for (const chat of state.chats) if (chat.deviceId === d.id) release(chat); Object.assign(d, value); } else state.devices.push(value);
    closeModal(); persist(); render(); toast("已保存示例目标引用，未检测真实设备。"); return true;
  }
  function reconcile() {
    for (const c of state.chats) {
      if (c.deviceGrant && deviceControlIssue(state, c, selected(c))) release(c);
    }
  }
  return { page, stageSummary, panel, action, change, submit, reconcile };
}
