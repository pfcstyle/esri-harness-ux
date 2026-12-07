import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createProjectState,
  projectConfig,
  importProjectConfig,
  validateProject,
  queueProjectFile,
  checkProjectUpdates,
} from "../project-state.js";
test("Git and Figma are optional; portable config excludes device paths and credentials", () => {
  const p = {
    id: "local-product",
    name: "Local Product",
    repo: null,
    figma: "",
    localPath: "/Users/me/work",
    token: "secret",
  };
  assert.equal(validateProject(p), "");
  const exported = projectConfig(p);
  assert.equal("localPath" in exported, false);
  assert.equal("token" in exported, false);
  const imported = importProjectConfig(JSON.stringify(exported));
  assert.equal(imported.id, p.id);
  assert.equal(imported.localPath, "");
});
test("project setup validates source URLs and repository-relative paths", () => {
  const p = createProjectState().projects[0];
  assert.equal(validateProject(p), "");
  assert.match(
    validateProject({ ...p, repo: { ...p.repo, root: "../private" } }),
    /相对路径/,
  );
  assert.match(
    validateProject({
      ...p,
      repo: { ...p.repo, remote: "https://token@internal/repo" },
    }),
    /Token/,
  );
  assert.match(
    validateProject({ ...p, figma: "https://figma.com.attacker.test/file/a" }),
    /Figma/,
  );
  assert.match(
    validateProject({
      ...p,
      repo: { ...p.repo, remote: "ssh://git:token@internal/repo" },
    }),
    /Token/,
  );
  assert.throws(() => importProjectConfig('{"schemaVersion":2}'));
});
test("checking project updates never replaces Chat inputs and is isolated and repeatable", () => {
  const state = {
    ...createProjectState(),
    materials: [],
    chats: [{ id: "one", projectId: "geoplatform", inputs: ["contract-v3"] }],
  };
  const p = state.projects[0];
  queueProjectFile(state, p.id, { path: "docs/decision.md" });
  const m = checkProjectUpdates(state, p);
  assert.equal(m.projectId, p.id);
  assert.deepEqual(state.chats[0].inputs, ["contract-v3"]);
  assert.equal(state.projectSync[p.id].pending.length, 1);
  assert.equal(checkProjectUpdates(state, p), null);
  assert.equal(state.materials.length, 1);
  assert.equal(checkProjectUpdates(state, { id: "local", repo: null }), null);
  queueProjectFile(state, "other", { path: "other.md" });
  assert.equal(state.projectSync[p.id].pending.length, 1);
});

test("scaffold prepares six stages and optional code directories without overwriting existing paths", async () => {
  const { planScaffold } = await import("../project-state.js");
  const p = {
    id: "new",
    name: "New Product",
    repo: null,
    scaffold: { root: "docs/delivery", codeDirectories: false },
  };
  const files = planScaffold(p, ["README.md"]);
  assert.equal(files.find((f) => f.path === "README.md").action, "skip");
  assert.equal(files.filter((f) => f.path.includes("/stage-")).length, 6);
  assert.equal(
    files.some((f) => f.path === "src/.gitkeep"),
    false,
  );
  const config = JSON.parse(
    files.find((f) => f.path === ".esri-harness/project.json").content,
  );
  assert.equal(config.id, "new");
  assert.equal("localPath" in config, false);
  assert.equal(
    planScaffold({
      ...p,
      scaffold: { ...p.scaffold, codeDirectories: true },
    }).filter((f) => /^(src|tests|prototypes)\//.test(f.path)).length,
    3,
  );
});
