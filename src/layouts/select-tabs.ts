import type { Features } from "~/features.ts";
import { selectedRecord, type State } from "~/store/state.ts";
import { timelineCount } from "~/tabs/timeline/build-items.ts";
import { listTabs, type Tab } from "~/tabs/index.ts";

export function selectTabs(features: Features) {
  return (state: State): Tab[] =>
    listTabs({
      record: selectedRecord(state),
      hideEmpty: state.hideEmpty,
      logsLines: state.logs ? state.logs.lines.length : null,
      configLoaded: Boolean(state.config),
      annotationsOn: features.active("annotations"),
      pendingAnnotations: state.annotations.filter((item) => item.status === "pending").length,
      timelineCount: (record) => timelineCount(record, features.active("timeline_queries")),
    });
}

export function sameTabs(a: Tab[], b: Tab[]): boolean {
  return (
    a.length === b.length &&
    a.every(
      (tab, index) =>
        tab.id === b[index].id && tab.count === b[index].count && tab.label === b[index].label,
    )
  );
}
