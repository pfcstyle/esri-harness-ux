import { strict as assert } from "node:assert";
import { test } from "node:test";
import { initialState } from "../src/app/seed";
import { reducer } from "../src/app/model";

test("adding a chat keeps the previous state immutable", () => {
  const chat = {
    ...initialState.chats[0],
    id: "test-chat",
    title: "A new chat",
    messages: [],
  };
  const next = reducer(initialState, { type: "add-chat", chat });
  assert.equal(next.chats[0].id, "test-chat");
  assert.equal(initialState.chats[0].id, "retry");
});

test("a chat update changes only the matching chat", () => {
  const next = reducer(initialState, {
    type: "update-chat",
    id: "retry",
    patch: { archived: true },
  });
  assert.equal(next.chats.find((chat) => chat.id === "retry")?.archived, true);
  assert.equal(
    next.chats.find((chat) => chat.id === "analysis")?.archived,
    false,
  );
});

test("project files and notifications append through typed actions", () => {
  const file = {
    id: "file-1",
    path: "docs/notes.md",
    title: "Notes",
    content: "Draft",
  };
  const withFile = reducer(initialState, { type: "add-project-file", file });
  assert.equal(withFile.projectFiles[0].id, file.id);
  const notification = {
    id: "note-1",
    projectId: "geoplatform",
    stage: 5 as const,
    title: "Ready",
    recipients: ["Ming Wei"],
    materialIds: ["accept"],
  };
  const withNotification = reducer(withFile, {
    type: "add-notification",
    notification,
  });
  assert.equal(withNotification.notifications[0].title, "Ready");
});
