import { test } from "node:test";
import assert from "node:assert/strict";
import { STAGES, migrateStageState } from "../stage-model.js";
test("six-stage migration merges old prototypes and preserves visual design, input references and source paths", () => {
  const state = {
    chats: [
      { stage: 2, inputs: ["v3"] },
      { stage: 4, inputs: ["design-v2"] },
      { stage: 3 },
      { stage: 6 },
    ],
    materials: [{ stage: 7, source: "docs/stage-07/results.md" }],
    inbox: [{ stage: 5 }],
    schedules: [{ stage: 4 }],
    stageExpanded: { 2: false, 4: true, 6: true },
    stage: 6,
    projectSync: { p: { pending: [{ path: "docs/stage-04/prototype.md" }] } },
  };
  migrateStageState(state);
  assert.deepEqual(
    state.chats.map((c) => c.stage),
    [2, 2, 3, 5],
  );
  assert.deepEqual(state.chats[1].inputs, ["design-v2"]);
  assert.equal(state.materials[0].source, "docs/stage-07/results.md");
  assert.equal(
    state.projectSync.p.pending[0].path,
    "docs/stage-04/prototype.md",
  );
  assert.equal(state.stageExpanded[2], true);
  assert.equal(state.inbox[0].stage, 4);
  assert.equal(state.schedules[0].stage, 2);
  migrateStageState(state);
  assert.equal(state.materials[0].stage, 6);
  assert.equal(STAGES.length, 6);
});
test("prototype repo/folder and Figma references survive portable config and validate independently", async () => {
  const { projectConfig, importProjectConfig, validateProject } = await import(
    "../project-state.js"
  );
  const p = {
    id: "prototype",
    name: "Product",
    repo: null,
    prototype: {
      repoMode: "separate",
      remote: "git@devtopia.internal:team/prototype.git",
      folder: "demo/web",
      figma: "https://www.figma.com/design/demo/Product",
    },
  };
  assert.equal(validateProject(p), "");
  assert.deepEqual(
    importProjectConfig(JSON.stringify(projectConfig(p))).prototype,
    p.prototype,
  );
  assert.match(
    validateProject({
      ...p,
      prototype: { ...p.prototype, folder: "../escape" },
    }),
    /相对路径/,
  );
});
