import { useEffect, useLayoutEffect, useMemo, useRef } from "preact/hooks";
import { ms, statusOf } from "~/format.ts";
import { selectedRecord } from "~/store/state.ts";
import { activeTabId } from "~/tabs/index.ts";
import { TabView } from "~/tabs/tab-view.tsx";
import { Button } from "~/ui/button.tsx";
import { ResizeHandle } from "~/ui/resize-handle.tsx";
import { TabBar } from "~/ui/tab-bar.tsx";
import { useBar, useStore } from "~/use-store.ts";
import { AnnotateButton, Controls, MinimizeButton } from "~/layouts/controls.tsx";
import { cornerDrag } from "~/layouts/corner-drag.ts";
import { reserveSpace } from "~/layouts/reserve-space.ts";
import { sameTabs, selectTabs } from "~/layouts/select-tabs.ts";
import { RequestPicker } from "~/layouts/request-picker/request-picker.tsx";
import { Settings } from "~/layouts/settings/settings.tsx";
import { clampHeight, clampWidth } from "~/layouts/size.ts";

const spaceEvents = ["inertia:navigate", "inertia:finish"];

type Props = { root: HTMLElement };

function Minimized({ root }: Props) {
  const { store } = useBar();
  const record = useStore(selectedRecord);
  const drag = useMemo(() => cornerDrag(root, store), [root, store]);
  const title = record
    ? `${record.status} ${record.method} ${record.uri} · ${ms(record.duration_ms)}`
    : "Laravel Debugbar";
  return (
    <Button
      variant="floating"
      icon="logo"
      data-status={record ? statusOf(record) : ""}
      aria-label="Show debugbar"
      title={title}
      onPointerDown={drag.down}
      onPointerMove={drag.move}
      onPointerUp={drag.up}
      onClick={() => !drag.consumeDrag() && store.setView("open")}
    />
  );
}

function Body({
  tab,
  settings,
  height,
}: {
  tab: string;
  settings: boolean;
  height: number | null;
}) {
  return (
    <div
      class="dbb-body"
      key={settings ? "settings" : tab}
      style={height === null ? undefined : `height:${height}px`}
    >
      {settings ? <Settings /> : <TabView tab={tab} />}
    </div>
  );
}

export function DebugbarLayout({ root }: Props) {
  const { store, features, annotations } = useBar();
  const view = useStore((state) => state.view);
  const dock = useStore((state) => state.dock);
  const fullscreen = useStore((state) => state.fullscreen);
  const settings = useStore((state) => state.settings);
  const wanted = useStore((state) => state.tab);
  const height = useStore((state) => state.height);
  const record = useStore(selectedRecord);
  const tabs = useStore(
    useMemo(() => selectTabs(features), [features]),
    sameTabs,
  );
  const strip = useRef<HTMLDivElement>(null);

  const open = view === "open";
  const active = activeTabId(tabs, wanted);
  const compact = store.state.compact;

  const checkCompact = () => {
    const bar = strip.current;
    const { state } = store;
    if (bar && state.dock === "bottom" && !state.compact && bar.scrollWidth > bar.clientWidth + 1) {
      store.setCompact(true, window.innerWidth);
    } else if (state.compact && window.innerWidth > state.compactAt + 60) {
      store.setCompact(false, state.compactAt);
    }
  };

  useLayoutEffect(() => {
    checkCompact();
    reserveSpace(root, store.state);
  });

  useEffect(() => {
    window.addEventListener("resize", checkCompact);
    return () => window.removeEventListener("resize", checkCompact);
  }, []);

  useEffect(() => {
    const respace = () => requestAnimationFrame(() => reserveSpace(root, store.state));
    for (const name of spaceEvents) document.addEventListener(name, respace);
    return () => {
      for (const name of spaceEvents) document.removeEventListener(name, respace);
    };
  }, [root, store]);

  if (view === "minimized") return <Minimized root={root} />;

  const select = (id: string) => {
    store.selectTab(id);
    if (id === "annotations") void annotations.load();
  };
  const tabValue = open && !settings ? active : null;
  const brand = (
    <Button
      variant="brand"
      icon="logo"
      aria-label="Toggle debugbar"
      title="Laravel Debugbar"
      onClick={() => store.setView(open ? "collapsed" : "open")}
    />
  );

  if (dock !== "bottom" && !open) {
    return (
      <div class="dbb-rail">
        {brand}
        <TabBar class="dbb-rail-tabs" tabs={tabs} value={null} onValueChange={select} />
        <div class="dbb-spacer" />
        {record && (
          <span
            class={`dbb-status ${statusOf(record)}`}
            title={`${record.method} ${record.uri} · ${ms(record.duration_ms)}`}
          >
            {record.status}
          </span>
        )}
        <AnnotateButton />
        <MinimizeButton />
      </div>
    );
  }

  const resize = open && (
    <ResizeHandle
      onResize={(x, y) => {
        if (dock === "bottom") {
          const header = root.querySelector<HTMLElement>(".dbb-header")?.offsetHeight ?? 0;
          store.setHeight(clampHeight(window.innerHeight - y - header));
        } else {
          store.setWidth(clampWidth(dock === "left" ? x : window.innerWidth - x));
        }
      }}
      onResizeEnd={() => store.save()}
    />
  );
  const picker = <RequestPicker />;
  const controls = <Controls open={open} settings={settings} dock={dock} fullscreen={fullscreen} />;
  const body = open && (
    <Body
      tab={active}
      settings={settings}
      height={dock === "bottom" && !fullscreen ? clampHeight(height) : null}
    />
  );

  if (dock === "bottom") {
    return (
      <>
        {resize}
        <div class="dbb-header">
          {brand}
          <TabBar
            class="dbb-tabstrip"
            tabs={tabs}
            value={tabValue}
            onValueChange={select}
            barRef={strip}
            placeKey={compact}
          />
          <div class="dbb-spacer" />
          {picker}
          {controls}
        </div>
        {body}
      </>
    );
  }

  return (
    <>
      {resize}
      <div class="dbb-header">
        {brand}
        <div class="dbb-spacer" />
        {controls}
      </div>
      <div class="dbb-select-row">{picker}</div>
      <TabBar class="dbb-tabs dbb-tabstrip" tabs={tabs} value={tabValue} onValueChange={select} />
      {body}
    </>
  );
}
