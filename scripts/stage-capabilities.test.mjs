import { test } from "node:test";
import assert from "node:assert/strict";
import { attachmentMaterial, stageMaterials, stageSources } from "../stage-capabilities.js";
import { projectConfig, importProjectConfig, validateProject } from "../project-state.js";

test("attachments stay chat-only until explicitly associated, and stage views isolate projects", () => {
  const attachment = attachmentMaterial({ name: "design.png", type: "image/png", size: 12, lastModified: 1 }, { id: "c", project: true, projectId: "p" }, "a");
  assert.equal(attachment.project, false);
  assert.equal(attachment.stage, 0);
  assert.deepEqual(attachment.chats, ["c"]);
  assert.equal(attachment.type, "图片");
  const materials = [attachment, { id: "b", projectId: "p", stage: 2, project: false }, { id: "d", projectId: "other", stage: 2 }];
  assert.deepEqual(stageMaterials(materials, "p", 2).map((m) => m.id), ["b"]);
});

test("stage sources inherit prototype references and export only portable source fields", () => {
  const p = { id: "p", name: "Product", repo: { remote: "git@devtopia.company:team/dev.git", branch: "main", root: "docs" }, prototype: { repoMode: "separate", remote: "git@devtopia.company:team/prototype.git", folder: "web", figma: "" } };
  assert.equal(stageSources(p, 2).remote, p.prototype.remote);
  assert.equal(stageSources(p, 5).remote, p.repo.remote);
  p.stageSources = { 4: { remote: "", folder: "tests/cases", figma: "", localPath: "/private", token: "private", interval: 5 } };
  const config = projectConfig(p);
  assert.deepEqual(config.stageSources[4], { remote: "", folder: "tests/cases", figma: "" });
  assert.deepEqual(importProjectConfig(JSON.stringify(config)).stageSources, config.stageSources);
  p.stageSources[4].folder = "../private";
  assert.match(validateProject(p), /相对路径/);
  p.stageSources[4] = { remote: "https://user:secret@devtopia.company/team.git", folder: "tests", figma: "" };
  assert.match(validateProject(p), /Token/);
});
