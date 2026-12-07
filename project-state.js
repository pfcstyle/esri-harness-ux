import { STAGES, STAGE_SCHEMA_VERSION } from "./stage-model.js";
// Shared project metadata is portable; device paths and private chats stay local.
export const DEFAULT_PROJECT = {
  id: "geoplatform",
  name: "GeoPlatform",
  description: "持续演进的地理信息产品",
  repo: {
    remote: "git@devtopia.example.internal:geo-platform/service-api.git",
    branch: "main",
    root: "docs/agentic",
  },
  figma: "",
  localPath: "~/work/service-api",
};
export function createProjectState(saved = {}) {
  const projects = saved.projects?.length
    ? saved.projects
    : [structuredClone(DEFAULT_PROJECT)];
  return {
    projects,
    activeProject: projects.some((p) => p.id === saved.activeProject)
      ? saved.activeProject
      : projects[0].id,
    projectSync: saved.projectSync || {},
  };
}
export function projectConfig(project) {
  return {
    schemaVersion: 1,
    stageSchemaVersion: STAGE_SCHEMA_VERSION,
    id: project.id,
    name: project.name,
    description: project.description || "",
    repo: project.repo
      ? {
          remote: project.repo.remote,
          branch: project.repo.branch,
          root: project.repo.root,
        }
      : null,
    figma: project.figma || "",
    stageSources: project.stageSources
      ? Object.fromEntries(Object.entries(project.stageSources).map(([stage, source]) => [stage, {
          remote: source.remote || "", folder: source.folder || "", figma: source.figma || "",
        }]))
      : undefined,
    prototype: project.prototype
      ? {
          repoMode: project.prototype.repoMode,
          remote: project.prototype.remote || "",
          folder: project.prototype.folder || "",
          figma: project.prototype.figma || "",
        }
      : null,
    layout: {
      artifactRoot:
        project.repo?.root ||
        project.scaffold?.root ||
        project.layout?.artifactRoot ||
        "docs/agentic",
    },
  };
}
export function validateProject(project) {
  if (!project.name?.trim()) return "请输入项目名称。";
  if (project.stageSources) {
    for (const [stage, source] of Object.entries(project.stageSources)) {
      if (!/^[1-6]$/.test(stage) || !source ||
          ![source.remote, source.folder, source.figma].every((v) => typeof v === "string"))
        return "阶段来源配置格式不正确。";
      const issue = validateProject({ name: project.name, figma: source.figma,
        repo: source.remote ? { remote: source.remote, branch: "main", root: source.folder || "docs/agentic" } : null,
        layout: source.folder ? { artifactRoot: source.folder } : undefined });
      if (issue) return issue;
    }
  }
  if (project.repo) {
    const { remote, branch, root } = project.repo;
    if (![remote, branch, root].every((v) => typeof v === "string"))
      return "仓库地址、分支与资料目录必须是文本。";
    if (
      !/^(git@[\w.-]+:[\w./-]+|ssh:\/\/[\w.@:/-]+|https?:\/\/[^\s]+)$/.test(
        remote,
      )
    )
      return "请填写有效的 Git SSH 或 HTTP(S) 仓库地址。";
    if (remote.startsWith("ssh://")) {
      try {
        if (new URL(remote).password)
          return "仓库地址中不要包含账号密码或 Token。";
      } catch {
        return "SSH 仓库地址格式不正确。";
      }
    }
    if (/^https?:/.test(remote)) {
      try {
        const url = new URL(remote);
        if (url.username || url.password)
          return "仓库地址中不要包含账号、密码或 Token。";
      } catch {
        return "仓库地址格式不正确。";
      }
    }
    if (!branch?.trim() || /[\s~^:?*\[\\]/.test(branch))
      return "请填写有效的协作分支。";
    if (
      !root ||
      root.startsWith("/") ||
      root.includes("\\") ||
      root.split("/").some((s) => ["..", ".git"].includes(s)) ||
      !/^[-\w./]+$/.test(root)
    )
      return "资料目录须为仓库内相对路径，不能包含 .. 或 .git。";
  }
  if (project.prototype) {
    const pt = project.prototype;
    if (!["project", "separate", "none"].includes(pt.repoMode))
      return "请选择原型仓库来源。";
    if (
      pt.folder &&
      (typeof pt.folder !== "string" ||
        pt.folder.startsWith("/") ||
        pt.folder.includes("\\") ||
        pt.folder.split("/").some((s) => ["..", ".git"].includes(s)))
    )
      return "原型 folder 必须是仓库内相对路径。";
    if (pt.repoMode === "separate") {
      const issue = validateProject({
        name: project.name,
        repo: { remote: pt.remote, branch: "main", root: "prototypes" },
      });
      if (issue) return issue;
    }
    if (pt.figma) {
      const issue = validateProject({ name: project.name, figma: pt.figma });
      if (issue) return issue;
    }
  }
  if (project.layout) {
    const root = project.layout.artifactRoot;
    if (
      typeof root !== "string" ||
      !/^[-\w./]+$/.test(root) ||
      root.startsWith("/") ||
      root.split("/").some((s) => ["..", ".git"].includes(s))
    )
      return "阶段资料目录须为安全的相对路径。";
  }
  if (project.figma) {
    try {
      const u = new URL(project.figma);
      if (
        u.protocol !== "https:" ||
        !(u.hostname === "figma.com" || u.hostname.endsWith(".figma.com")) ||
        u.username ||
        u.password
      )
        return "请填写 HTTPS 的 Figma 项目或文件链接。";
    } catch {
      return "请填写有效的 Figma 链接。";
    }
  }
  return "";
}
export function importProjectConfig(text) {
  const raw = JSON.parse(text);
  if (
    raw.schemaVersion !== 1 ||
    typeof raw.id !== "string" ||
    !/^[-\w]{1,100}$/.test(raw.id) ||
    typeof raw.name !== "string" ||
    (raw.repo !== null &&
      raw.repo !== undefined &&
      typeof raw.repo !== "object")
  )
    throw new Error("不是有效的 Esri Harness 项目配置。");
  const project = {
    id: raw.id,
    name: raw.name,
    description: typeof raw.description === "string" ? raw.description : "",
    repo: raw.repo
      ? {
          remote: raw.repo.remote,
          branch: raw.repo.branch,
          root: raw.repo.root,
        }
      : null,
    figma: raw.figma || "",
    stageSources: raw.stageSources
      ? Object.fromEntries(Object.entries(raw.stageSources).map(([stage, source]) => [stage, {
          remote: source?.remote || "", folder: source?.folder || "", figma: source?.figma || "",
        }]))
      : undefined,
    localPath: "",
    prototype: raw.prototype
      ? {
          repoMode: raw.prototype.repoMode,
          remote: raw.prototype.remote || "",
          folder: raw.prototype.folder || "",
          figma: raw.prototype.figma || "",
        }
      : null,
    layout: raw.layout ? { artifactRoot: raw.layout.artifactRoot } : undefined,
  };
  const error = validateProject(project);
  if (error) throw new Error(error);
  return project;
}
export function stageDirectory(project, stage) {
  return `${project.repo?.root || project.scaffold?.root || project.layout?.artifactRoot || "docs/agentic"}/${stage ? "stage-" + String(stage).padStart(2, "0") : "project"}`;
}
export function queueProjectFile(state, projectId, file) {
  const sync = (state.projectSync[projectId] ||= {
    pending: [],
    pushed: [],
    checked: false,
  });
  sync.pending.push(file);
  return sync;
}
export function checkProjectUpdates(state, project) {
  if (!project.repo) return null;
  const sync = (state.projectSync[project.id] ||= {
    pending: [],
    pushed: [],
    checked: false,
  });
  sync.lastChecked = new Date().toISOString();
  if (sync.checked) return null;
  sync.checked = true;
  const id = "upstream-" + project.id;
  const material = {
    id,
    project: true,
    projectId: project.id,
    name: "自动重试 · 产品合同",
    type: "文档",
    version: "v4 · b92f1e7（演示）",
    stage: 1,
    owner: "项目协作者",
    status: "上游新版 · 未选入",
    desc: "演示上游变更：补充重试取消与日志保留边界。当前 Chat 已选的 v3 不会自动替换。",
    source: `${stageDirectory(project, 1)}/retry-contract.md @ b92f1e7（模拟获取）`,
    syncState: "fetched-demo",
  };
  state.materials.push(material);
  return material;
}

export function scaffoldFiles(project) {
  const root =
    project.repo?.root ||
    project.scaffold?.root ||
    project.layout?.artifactRoot ||
    "docs/agentic";
  const files = [
    {
      path: ".esri-harness/project.json",
      content: JSON.stringify(projectConfig(project), null, 2),
    },
    {
      path: "README.md",
      content: `# ${project.name}\n\n${project.description || "产品项目"}\n\n阶段资料：${root}/。设计内容使用 Figma；私有 Chat 留在本机。\n`,
    },
    {
      path: ".gitignore",
      content: "node_modules/\n.DS_Store\n.env\n.esri-harness/local/\n",
    },
    {
      path: root + "/README.md",
      content:
        "# 阶段资料\n\n阶段独立推进。仅保存已确认成果、来源与版本；不自动同步完整 Chat。\n",
    },
    {
      path: root + "/handoffs/README.md",
      content:
        "# 交接记录\n\n记录成果路径、固定版本、目标阶段、负责人和开放问题。\n",
    },
  ];
  for (let stage = 1; stage <= STAGES.length; stage++)
    files.push({
      path: `${root}/stage-${String(stage).padStart(2, "0")}/README.md`,
      content: `# Phase ${stage} · ${STAGES[stage - 1]}\n\n## 已确认成果\n\n## 输入来源与版本\n\n## 决策和开放问题\n`,
    });
  if (project.scaffold?.codeDirectories)
    for (const dir of ["src", "tests", "prototypes"])
      files.push({ path: dir + "/.gitkeep", content: "" });
  return files;
}
export function planScaffold(project, existingPaths = []) {
  return scaffoldFiles(project).map((file) => ({
    ...file,
    kind: "项目骨架",
    action: existingPaths.includes(file.path) ? "skip" : "create",
  }));
}
