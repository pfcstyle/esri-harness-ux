import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createPlatformState,
  settleChat,
  switchEnvironment,
  executionIssue,
  nextRun,
  createScheduledChat,
  validHttpUrl,
} from "../platform-state.js";
test("archive preserves history, materials and independent schedules; restore permits execution", () => {
  const s = { ...createPlatformState(), chats: [] };
  const c = {
    environment: "local",
    providerId: "codex-local",
    inputs: ["contract-v3"],
    messages: [{ text: "decision" }],
    browserGranted: true,
  };
  s.schedules.push({ id: "job", enabled: true });
  settleChat(c, true);
  assert.match(executionIssue(s, c), /归档/);
  assert.equal(c.browserGranted, false);
  assert.deepEqual(c.inputs, ["contract-v3"]);
  assert.equal(c.messages[0].text, "decision");
  assert.equal(s.schedules[0].enabled, true);
  settleChat(c, false);
  assert.equal(executionIssue(s, c), "");
});
test("environment changes revoke BrowserUse and prevent cross-environment provider use", () => {
  const s = createPlatformState();
  const c = {
    environment: "local",
    providerId: "codex-local",
    browserGranted: true,
  };
  switchEnvironment(s, c, "ssh-demo");
  assert.equal(c.browserGranted, false);
  assert.equal(c.providerId, "");
  assert.match(executionIssue(s, c), /未连接/);
  s.environments[2].connected = true;
  c.providerId = "codex-local";
  assert.match(executionIssue(s, c), /Provider/);
});
test("daily, weekday, weekly and one-time schedules advance in local time", () => {
  const now = new Date(2026, 11, 4, 18, 0); // Friday
  assert.equal(nextRun({ enabled: false }, now), null);
  const date = nextRun(
    { enabled: true, cadence: "weekdays", time: "09:00" },
    now,
  );
  assert.equal(date.getDay(), 1);
  assert.equal(date.getHours(), 9);
  assert.equal(
    nextRun({ enabled: true, cadence: "daily", time: "19:00" }, now).getDate(),
    4,
  );
  assert.equal(
    nextRun(
      { enabled: true, cadence: "weekly", time: "09:00", weekday: 3 },
      now,
    ).getDay(),
    3,
  );
  assert.equal(
    nextRun({ enabled: true, cadence: "once", once: "2020-01-01" }, now),
    null,
  );
});
test("manual schedule demonstration creates a new chat with only chosen inputs; unavailable provider blocks it", () => {
  const s = { ...createPlatformState(), chats: [] };
  const job = {
    name: "Review",
    environment: "local",
    providerId: "codex-local",
    project: true,
    stage: 6,
    prompt: "Review diffs",
    inputs: ["approved-v2"],
  };
  const chat = createScheduledChat(s, job, "run-1");
  assert.equal(s.chats.length, 1);
  assert.deepEqual(chat.inputs, ["approved-v2"]);
  assert.notEqual(chat.inputs, job.inputs);
  s.providers[0].enabled = false;
  assert.equal(createScheduledChat(s, job, "run-2"), null);
  assert.equal(s.chats.length, 1);
});
test("browser and LAN references accept only HTTP(S)", () => {
  assert.equal(validHttpUrl("http://dev.internal:4310"), true);
  assert.equal(validHttpUrl("https://localhost/path"), true);
  for (const value of ["javascript:alert(1)", "file:///etc/passwd", "invalid"])
    assert.equal(validHttpUrl(value), false);
});
