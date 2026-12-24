import { render } from "preact";
import { createApi, prefixOf } from "~/api.ts";
import { readBoot } from "~/boot.ts";
import { loadExtra } from "~/extras.ts";
import { createFeatures } from "~/features.ts";
import { createAnnotations } from "~/annotations/create-annotations.ts";
import { createHost } from "~/host.ts";
import { createHistory } from "~/history.ts";
import { AnnotationsLayer } from "~/layouts/annotation-layer/annotations-layer.tsx";
import { DebugbarLayout } from "~/layouts/debugbar-layout.tsx";
import { bindRoot, watchSystemTheme } from "~/layouts/root-attributes.ts";
import { languageFor } from "~/languages/index.ts";
import { createStore } from "~/store/create-store.ts";
import { createPoller, createTracker, pollEvery, watchRequests } from "~/tracking.ts";
import { BarContext } from "~/use-store.ts";

export async function start() {
  const boot = readBoot();
  const language = languageFor(boot.language);
  const features = createFeatures(boot.features);
  const store = createStore({ storage: localStorage, page: boot.id ?? 0 });
  const api = createApi(window.fetch.bind(window), prefixOf(boot));
  const track = createTracker(store, api);
  const history = createHistory({ store, api, track });
  const { host, shadow, root } = await createHost();
  const annotations = createAnnotations({ store, api, host });
  const bar = { store, boot, language, features, api, track, history, annotations };
  bindRoot(root, store);
  watchSystemTheme(store);
  render(
    <BarContext.Provider value={bar}>
      <DebugbarLayout root={root} />
    </BarContext.Provider>,
    root,
  );
  if (features.active("annotations")) {
    const mount = document.createElement("div");
    mount.style.display = "contents";
    shadow.insertBefore(mount, root);
    render(
      <BarContext.Provider value={bar}>
        <AnnotationsLayer root={root} />
      </BarContext.Provider>,
      mount,
    );
    void annotations.load();
  }
  watchRequests(track);
  setInterval(createPoller(store, api, boot, track), pollEvery);
  for (const id of Array.isArray(boot.stacked) ? boot.stacked : []) void track(id);
  void track(boot.id ?? 0, true);
  void loadExtra("logs", bar);
  void loadExtra("config", bar);
}
