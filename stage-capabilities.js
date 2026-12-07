// Product proposal only: these mappings do not change the shared workflow contracts.
export const STAGE_SKILLS = [
  ["esri-product-delivery-workflow", "issue-summary"],
  ["esri-ux-implement", "esri-ux-review", "figma-product-review"],
  ["esri-design-system-alignment", "esri-a11y-web", "figma-product-review"],
  ["esri-natural-language-test-case"],
  ["esri-coding", "esri-auto-fix", "esri-review-pr"],
  ["esri-browser-e2e-test-case", "esri-app-e2e-test-case", "esri-desktop-e2e-test-case"],
];
export function stageMaterials(materials, projectId, stage) {
  return materials.filter((m) => m.projectId === projectId && m.stage === stage);
}
export function attachmentMaterial(file, chat, id) {
  return {
    id, name: file.name, type: file.type.startsWith("image/") ? "图片" : "文件",
    version: "本机附件", owner: "Yawei", project: false,
    projectId: chat.project ? chat.projectId : null, stage: 0, chats: [chat.id],
    status: "仅当前 Chat", source: "本机选择 · 仅保存附件信息（演示）",
    desc: `${file.size} bytes · ${file.type || "未知类型"}。原型未读取文件内容。`,
    attachment: { size: file.size, mime: file.type, lastModified: file.lastModified },
  };
}
export function stageSources(project, stage) {
  const configured = project.stageSources?.[stage];
  if (configured) return configured;
  const pt = stage === 2 ? project.prototype : null;
  return {
    remote: pt?.repoMode === "separate" ? pt.remote : pt?.repoMode === "none" ? "" : project.repo?.remote || "",
    folder: pt?.folder || "",
    figma: pt?.figma || project.figma || "",
  };
}
