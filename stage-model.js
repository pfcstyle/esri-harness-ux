export const STAGE_SCHEMA_VERSION = 2;
export const STAGES = [
  "产品分析",
  "原型设计",
  "视觉设计",
  "测试用例",
  "开发",
  "E2E Test",
];
export function remapLegacyStage(stage) {
  return stage === 4 ? 2 : stage > 4 ? stage - 1 : stage;
}
export function migrateStageState(state) {
  if (state.stageSchemaVersion === STAGE_SCHEMA_VERSION) return;
  for (const collection of ["chats", "materials", "inbox", "schedules"])
    for (const item of state[collection] || []) {
      if (item.stage) {
        const old = item.stage;
        item.stage = remapLegacyStage(old);
        if (old !== item.stage) item.legacyStage = old;
      }
    }
  const expanded = {};
  for (const [stage, value] of Object.entries(state.stageExpanded || {})) {
    const key = remapLegacyStage(Number(stage));
    expanded[key] = expanded[key] || value;
  }
  state.stageExpanded = expanded;
  state.stage = remapLegacyStage(state.stage);
  state.stageSchemaVersion = STAGE_SCHEMA_VERSION;
}
