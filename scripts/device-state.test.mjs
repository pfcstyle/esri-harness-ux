import { test } from "node:test";
import assert from "node:assert/strict";
import { createDeviceState, suiteKey, suiteIssue, deviceControlIssue, hasDeviceGrant } from "../device-state.js";
import { createPlatformState } from "../platform-state.js";
const setup = () => {
  const state = { ...createPlatformState(), ...createDeviceState() };
  const chat = { id: "c", environment: "local", providerId: "codex-local" };
  return { state, chat };
};
test("test suites are per environment; iOS requires macOS and pending native macOS adapter cannot claim readiness", () => {
  const { state } = setup(), d = state.devices.find((x) => x.profile === "ios");
  assert.equal(suiteIssue(state, d), "");
  state.testHostPlatforms.local = "windows";
  assert.match(suiteIssue(state, d), /不兼容/);
  state.testSuites[suiteKey(d)] = { installed: true };
  assert.equal(state.testSuites["other:ios"], undefined);
  state.testHostPlatforms.local = "macos";
  assert.match(suiteIssue(state, { environment: "local", profile: "macos" }), /待验证/);
});
test("agent test control requires an installed suite, running target and an unoccupied device", () => {
  const { state, chat } = setup(), d = state.devices.find((x) => x.profile === "android");
  assert.match(deviceControlIssue(state, chat, d), /安装测试套件/);
  state.testSuites[suiteKey(d)] = { installed: true };
  assert.match(deviceControlIssue(state, chat, d), /启动测试目标/);
  d.running = true; d.leasedBy = "other-chat";
  assert.match(deviceControlIssue(state, chat, d), /另一条 Chat/);
  d.leasedBy = chat.id;
  assert.equal(deviceControlIssue(state, chat, d), "");
  chat.archived = true;
  assert.match(deviceControlIssue(state, chat, d), /归档/);
});
test("environment changes invalidate target access and grants; disconnected and disabled provider prevent execution", () => {
  const { state, chat } = setup(), d = state.devices[0];
  state.testSuites[suiteKey(d)] = { installed: true };
  chat.deviceGrant = { device: d.id, environment: "local" };
  assert.equal(hasDeviceGrant(chat, d), true);
  chat.environment = "ssh-demo";
  assert.equal(hasDeviceGrant(chat, d), false);
  assert.match(deviceControlIssue(state, chat, d), /不一致/);
  chat.environment = "local";
  state.providers[0].enabled = false;
  assert.notEqual(deviceControlIssue(state, chat, d), "");
  state.providers[0].enabled = true; state.environments[0].connected = false;
  assert.match(deviceControlIssue(state, chat, d), /未连接/);
});
