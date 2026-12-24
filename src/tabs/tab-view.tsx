import { isActivityTab } from "~/tabs/index.ts";
import { AiTab } from "~/tabs/ai/ai.tsx";
import { AnnotationsTab } from "~/tabs/annotations/annotations.tsx";
import { ActivityTab } from "~/tabs/activity/activity.tsx";
import { ConfigTab } from "~/tabs/config/config.tsx";
import { CustomTab } from "~/tabs/custom/custom.tsx";
import { ExceptionsTab } from "~/tabs/exceptions/exceptions.tsx";
import { InertiaTab } from "~/tabs/inertia/inertia.tsx";
import { LogsTab } from "~/tabs/logs/logs.tsx";
import { MessagesTab } from "~/tabs/messages/messages.tsx";
import { missingText } from "~/tabs/missing-text.ts";
import { QueriesTab } from "~/tabs/queries/queries.tsx";
import { TimelineTab } from "~/tabs/timeline/timeline.tsx";
import { RequestTab } from "~/tabs/request/request.tsx";
import { SessionTab } from "~/tabs/session/session.tsx";
import { ViewsTab } from "~/tabs/views/views.tsx";
import { selectedRecord } from "~/store/state.ts";
import { useStore } from "~/use-store.ts";

export function TabView({ tab }: { tab: string }) {
  const record = useStore(selectedRecord);
  const stored = useStore((state) =>
    state.selected === null ? null : state.records.get(state.selected),
  );

  if (tab === "views") return <ViewsTab />;
  if (tab === "annotations") return <AnnotationsTab />;
  if (!record) return <p class="dbb-empty">{missingText(stored)}</p>;
  if (tab.startsWith("custom:")) {
    const collector = record.custom?.find((item) => `custom:${item.name}` === tab);
    return <CustomTab collector={collector} />;
  }
  if (tab === "ai") return <AiTab record={record} />;
  if (tab === "exceptions") return <ExceptionsTab record={record} />;
  if (tab === "inertia") return <InertiaTab record={record} />;
  if (tab === "session") return <SessionTab record={record} />;
  if (tab === "config") return <ConfigTab />;
  if (tab === "logs") return <LogsTab />;
  if (tab === "timeline") return <TimelineTab record={record} />;
  if (tab === "queries") return <QueriesTab record={record} />;
  if (tab === "messages") return <MessagesTab record={record} />;
  if (isActivityTab(tab)) return <ActivityTab record={record} kind={tab} />;
  return <RequestTab record={record} />;
}
