import { stageDirectory } from "./project-state.js";

export function terminalDemo(command, directory) {
  if (command === "pwd") return directory;
  if (command === "ls") return "README.md  docs/  src/  tests/";
  if (command === "git status") return "On branch feature/retry\nChanges not staged for commit:\n  modified: src/retry.ts\n\n演示输出；未检查实际仓库。";
  return "原型未执行此命令。可尝试 pwd、ls 或 git status。";
}

export function createChatTools(ctx) {
  const { state, current, project, esc, icon, button, badge, persist, render, toast } = ctx;
  const tools = [["context", "上下文", "file"], ["browser", "Browser", "browser"], ["files", "Files", "folder"], ["terminal", "Terminal", "terminal"], ["devices", "Devices", "phone"]];
  const session = (c) => (state.auxiliarySessions[`${c.id}:${c.environment}`] ||= { file: "README.md", commands: [], draft: "" });
  const directory = (c) => c.environment === "local" ? (c.project ? project().localPath || "本机工作目录（演示）" : "独立 Chat 工作目录（演示）") : "所选远程环境工作目录（演示）";
  const environment = (c) => state.environments.find((e) => e.id === c.environment);
  function rail() {
    return `<nav class="chat-tool-rail" aria-label="Chat 辅助工具">${tools.map(([id, label, symbol]) => button(icon(symbol, 18) + `<span>${label}</span>`, "auxiliary-tool", "tool-rail-button " + (state.panel && state.tool === id ? "selected" : ""), `data-id="${id}" aria-label="${label} 侧栏" aria-pressed="${state.panel && state.tool === id}" title="${label}"`)).join("")}</nav>`;
  }
  function panel(c) {
    const s = session(c), env = environment(c), terminal = state.tool === "terminal";
    const files = ["README.md", "src/retry.ts", "tests/retry.test.ts", ...(c.project ? [stageDirectory(project(), c.stage) + "/notes.md"] : [])];
    const content = s.file === "src/retry.ts" ? "// 示例文件 · 未读取真实仓库\nexport async function retry(operation) {\n  // 添加退避重试与幂等约束\n  return operation();\n}" : s.file === "tests/retry.test.ts" ? "// 示例测试文件\n// 覆盖超时、502 与响应丢失。" : "# " + s.file + "\n\n这是用于讨论 Files 侧栏的示例内容。\n实际文件由当前执行环境提供。";
    return `<aside class="context-panel auxiliary-panel" id="auxiliary-panel" aria-label="${terminal ? "Terminal" : "Files"} 侧栏"><div class="panel-title"><strong id="auxiliary-title" tabindex="-1">${terminal ? "Terminal" : "Files"}</strong>${button(icon("x"), "auxiliary-close", "icon-button", `aria-label="关闭 ${terminal ? "Terminal" : "Files"}"`)}</div><p class="helper">${icon(env?.type === "ssh" ? "terminal" : "laptop", 13)} ${esc(env?.name || "未选择环境")} · ${badge("演示")}</p><p class="tool-directory"><code>${esc(directory(c))}</code></p>${terminal ? `<div class="terminal-output" id="terminal-output" role="log" aria-label="终端输出" aria-live="polite"><p class="terminal-intro">Terminal · 命令与输出均为模拟，不运行本机 Shell。</p>${s.commands.map((entry) => `<div><strong>$ ${esc(entry.command)}</strong><pre>${esc(entry.output)}</pre></div>`).join("")}</div><form data-form="terminal-command" class="terminal-command"><label class="field">命令<input id="terminal-command" name="command" autocomplete="off" spellcheck="false" placeholder="pwd / ls / git status" value="${esc(s.draft)}" ${c.archived || !env?.connected ? "disabled" : ""} required></label><button class="btn" ${c.archived || !env?.connected ? "disabled" : ""}>运行（演示）</button></form><p class="helper">${c.archived ? "归档 Chat 保留输出；恢复后可继续。" : !env?.connected ? "所选环境未连接。" : "切换 Chat 或执行环境时，终端记录分别保留。"}</p>` : `<div class="file-explorer" role="group" aria-label="工作目录文件">${files.map((path) => button(icon("file", 14) + esc(path), "auxiliary-file", "file-explorer-row " + (s.file === path ? "selected" : ""), `data-id="${esc(path)}" aria-pressed="${s.file === path}"`)).join("")}</div><div class="file-preview"><h3>${esc(s.file)}</h3><pre>${esc(content)}</pre></div><p class="helper">仅展示示例文件。查看文件不会自动带入 Chat，也不改变物料归属。</p>`}</aside>`;
  }
  function action(a, b) {
    if (a === "auxiliary-tool") {
      const tool = b.dataset.id;
      state.panel = state.tool === tool ? !state.panel : true;
      state.tool = tool; render();
      if (state.panel) document.querySelector(tool === "browser" ? "#browser-url" : tool === "context" ? "#chat-context" : tool === "devices" ? "#device-panel-title" : "#auxiliary-title")?.focus();
      return true;
    }
    if (a === "auxiliary-close") {
      state.panel = false; render(); document.querySelector(`.tool-rail-button[data-id="${state.tool}"]`)?.focus(); return true;
    }
    if (a === "auxiliary-file") { session(current()).file = b.dataset.id; persist(); render(); return true; }
    return false;
  }
  function input(el) {
    if (el.id !== "terminal-command") return;
    session(current()).draft = el.value; persist();
  }
  function submit(f, data) {
    if (f.dataset.form !== "terminal-command") return false;
    const c = current(), command = String(data.get("command") || "").trim();
    if (c.archived || !environment(c)?.connected) { toast("请先恢复 Chat 并连接执行环境。"); return true; }
    if (!command) return true;
    const s = session(c); s.commands.push({ command, output: terminalDemo(command, directory(c)) }); s.draft = "";
    persist(); render(); document.getElementById("terminal-command")?.focus();
    const log = document.getElementById("terminal-output"); if (log) log.scrollTop = log.scrollHeight;
    return true;
  }
  return { rail, panel, action, input, submit };
}
