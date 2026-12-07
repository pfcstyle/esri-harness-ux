import { useEffect, type ReactNode } from "react";
import { AppProvider, useApp } from "./AppContext";
import { Sidebar } from "../layout/Sidebar";
import { Topbar } from "../layout/Topbar";
import { ChatPage } from "../features/chat/ChatPage";
import {
  InboxPage,
  MaterialsPage,
  MembersPage,
  OverviewPage,
  ProjectSyncPage,
  StagePage,
} from "../features/project/ProjectPages";
import { SettingsPage } from "../features/settings/SettingsPage";
import { DialogHost } from "../components/Dialogs";
import type { View } from "./model";

export function App() {
  return (
    <AppProvider>
      <Workbench />
    </AppProvider>
  );
}

function Workbench() {
  const { state, dispatch } = useApp();
  useEffect(() => {
    if (!state.toast) return;
    const timeout = window.setTimeout(
      () => dispatch({ type: "patch", patch: { toast: "" } }),
      3500,
    );
    return () => window.clearTimeout(timeout);
  }, [state.toast, dispatch]);

  const content: Record<View, ReactNode> = {
    chat: <ChatPage />,
    overview: <OverviewPage />,
    stage: <StagePage />,
    materials: <MaterialsPage />,
    members: <MembersPage />,
    inbox: <InboxPage />,
    "project-sync": <ProjectSyncPage />,
    providers: <SettingsPage section="providers" />,
    environments: <SettingsPage section="environments" />,
    schedules: <SettingsPage section="schedules" />,
    "browser-settings": <SettingsPage section="browser-settings" />,
    "runner-settings": <SettingsPage section="runner-settings" />,
    devices: <SettingsPage section="devices" />,
    archived: <SettingsPage section="archived" />,
  };
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        跳到主要内容
      </a>
      <Sidebar />
      <main id="main">
        <Topbar />
        {content[state.view]}
      </main>
      <DialogHost />
      {state.toast && (
        <div className="toast" role="status" aria-live="polite">
          {state.toast}
        </div>
      )}
    </div>
  );
}
