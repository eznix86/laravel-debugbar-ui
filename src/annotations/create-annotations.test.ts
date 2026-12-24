import { describe, expect, test } from "vite-plus/test";

import { createApi } from "~/api.ts";
import { createAnnotations } from "~/annotations/create-annotations.ts";
import { createStore } from "~/store/create-store.ts";
import { memoryStorage } from "~/testing/bar.tsx";
import type { Annotation, PopupState } from "~/types/annotation.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

const note = (id: number, status = "pending"): Annotation => ({
  id,
  status,
  note: `note ${id}`,
  path: "/orders",
  selector: "h1",
});

type Call = { url: string; method: string; body: unknown };

function setup(answer: (call: Call) => Response | Promise<Response> = () => json([])) {
  const calls: Call[] = [];
  const send = async (url: string, init?: RequestInit) => {
    const call = {
      url,
      method: init?.method ?? "GET",
      body: typeof init?.body === "string" ? JSON.parse(init.body) : undefined,
    };
    calls.push(call);
    return answer(call);
  };
  const store = createStore({ storage: memoryStorage(), page: 7 });
  const api = createApi(send, "/_debugbar", () => "token");
  const annotations = createAnnotations({
    store,
    api,
    page: () => ({ href: "http://localhost/orders", pathname: "/orders" }),
  });
  return { store, annotations, calls };
}

const target = {} as Element;

const popupOn = (annotation: Annotation | null): Omit<PopupState, "serial"> => ({
  annotation,
  target,
  selector: "main > h1",
  element: { tag: "h1", text: "Orders", id: null, classes: [] },
  component: null,
});

describe("loading annotations", () => {
  test("keeps the list in the store", async () => {
    const { store, annotations } = setup(() => json([note(1), note(2)]));

    await annotations.load();

    expect(store.state.annotations.map((item) => item.id)).toEqual([1, 2]);
  });

  test("tells the listeners about a new list", async () => {
    const { store, annotations } = setup(() => json([note(1)]));
    let calls = 0;
    store.subscribe(() => (calls += 1));

    await annotations.load();

    expect(calls).toBe(1);
  });

  test("does not tell the listeners when the list did not change", async () => {
    const { store, annotations } = setup(() => json([note(1)]));
    await annotations.load();
    let calls = 0;
    store.subscribe(() => (calls += 1));

    await annotations.load();

    expect(calls).toBe(0);
  });

  test("asks the server for the list", async () => {
    const { annotations, calls } = setup();

    await annotations.load();

    expect(calls).toEqual([{ url: "/_debugbar/annotations", method: "GET", body: undefined }]);
  });

  test("keeps the old list when the server fails", async () => {
    let fail = false;
    const { store, annotations } = setup(() => (fail ? json({}, 500) : json([note(1)])));
    await annotations.load();
    fail = true;

    await annotations.load();

    expect(store.state.annotations).toHaveLength(1);
  });

  test("keeps the old list when the answer is not JSON", async () => {
    let broken = false;
    const { store, annotations } = setup(() =>
      broken ? new Response("<html>oops</html>") : json([note(1)]),
    );
    await annotations.load();
    broken = true;

    const load = annotations.load();

    await expect(load).resolves.toBeUndefined();
    expect(store.state.annotations).toHaveLength(1);
  });

  test("keeps the old list when the answer is not a list", async () => {
    const { store, annotations } = setup(() => json({ message: "no" }));

    await annotations.load();

    expect(store.state.annotations).toEqual([]);
  });

  test("does not throw when the network fails", async () => {
    const store = createStore({ storage: memoryStorage() });
    const api = createApi(
      () => Promise.reject(new Error("offline")),
      "/_debugbar",
      () => "token",
    );
    const annotations = createAnnotations({ store, api });

    await expect(annotations.load()).resolves.toBeUndefined();
  });
});

describe("picking", () => {
  test("starts and stops", () => {
    const { store, annotations } = setup();

    annotations.setPicking(true);
    const started = store.state.picking;
    annotations.setPicking(false);

    expect([started, store.state.picking]).toEqual([true, false]);
  });

  test("toggles", () => {
    const { store, annotations } = setup();

    annotations.togglePicking();
    annotations.togglePicking();
    annotations.togglePicking();

    expect(store.state.picking).toBe(true);
  });

  test("closes an open popup when it starts", () => {
    const { store, annotations } = setup();
    annotations.openPopup(popupOn(null));

    annotations.setPicking(true);

    expect(store.state.popup).toBeNull();
  });
});

describe("the popup", () => {
  test("opens for an element", () => {
    const { store, annotations } = setup();

    annotations.openPopup(popupOn(null));

    expect(store.state.popup?.selector).toBe("main > h1");
  });

  test("each opening is a new popup", () => {
    const { store, annotations } = setup();
    annotations.openPopup(popupOn(null));
    const first = store.state.popup?.serial;

    annotations.openPopup(popupOn(null));

    expect(store.state.popup?.serial).not.toBe(first);
  });

  test("closes", () => {
    const { store, annotations } = setup();
    annotations.openPopup(popupOn(null));

    annotations.closePopup();

    expect(store.state.popup).toBeNull();
  });
});

describe("saving a note", () => {
  test("a new note is sent with the page, the selector and the request id", async () => {
    const { annotations, calls } = setup(() => json({}));
    annotations.openPopup(popupOn(null));

    await annotations.save("  Make it bigger  ");

    expect(calls[0]).toEqual({
      url: "/_debugbar/annotations",
      method: "POST",
      body: {
        note: "Make it bigger",
        url: "http://localhost/orders",
        path: "/orders",
        selector: "main > h1",
        element: { tag: "h1", text: "Orders", id: null, classes: [] },
        request_id: 7,
        component: null,
      },
    });
  });

  test("an empty note is refused and sends nothing", async () => {
    const { annotations, calls } = setup();
    annotations.openPopup(popupOn(null));

    const message = await annotations.save("   ");

    expect([message, calls.length]).toEqual(["Write a note first.", 0]);
  });

  test("a saved note closes the popup and loads the list again", async () => {
    const { store, annotations, calls } = setup(() => json([]));
    annotations.openPopup(popupOn(null));

    const message = await annotations.save("Bigger");

    expect([message, store.state.popup, calls.at(-1)?.method]).toEqual([null, null, "GET"]);
  });

  test("an edited note is sent as a change to that annotation", async () => {
    const { annotations, calls } = setup(() => json({}));
    annotations.openPopup(popupOn(note(5)));

    await annotations.save("Changed");

    expect(calls[0]).toEqual({
      url: "/_debugbar/annotations/5",
      method: "PATCH",
      body: { note: "Changed" },
    });
  });

  test("a refused note keeps the popup open and gives the message of the server", async () => {
    const { store, annotations } = setup(() => json({ message: "Too long." }, 422));
    annotations.openPopup(popupOn(null));

    const message = await annotations.save("Bigger");

    expect([message, store.state.popup !== null]).toEqual(["Too long.", true]);
  });

  test("a failed request gives a standard message", async () => {
    const store = createStore({ storage: memoryStorage() });
    const api = createApi(
      () => Promise.reject(new Error("offline")),
      "/_debugbar",
      () => "token",
    );
    const annotations = createAnnotations({
      store,
      api,
      page: () => ({ href: "http://localhost/orders", pathname: "/orders" }),
    });
    annotations.openPopup(popupOn(null));

    const message = await annotations.save("Bigger");

    expect(message).toBe("The note was not saved.");
  });
});

describe("changing an annotation from the popup", () => {
  test("Resolve sets the status to resolved and closes the popup", async () => {
    const { store, annotations, calls } = setup(() => json({}));
    annotations.openPopup(popupOn(note(5)));

    const message = await annotations.resolvePopup();

    expect([message, calls[0].body, store.state.popup]).toEqual([
      null,
      { status: "resolved" },
      null,
    ]);
  });

  test("Delete removes the annotation and closes the popup", async () => {
    const { store, annotations, calls } = setup(() => json({}));
    annotations.openPopup(popupOn(note(5)));

    const message = await annotations.deletePopup();

    expect([message, calls[0].method, store.state.popup]).toEqual([null, "DELETE", null]);
  });

  test("a failed change keeps the popup and gives a message", async () => {
    const { store, annotations } = setup(() => json({}, 500));
    annotations.openPopup(popupOn(note(5)));

    const message = await annotations.resolvePopup();

    expect([message, store.state.popup !== null]).toEqual(["The change was not saved.", true]);
  });

  test("a popup for a new note has nothing to resolve or delete", async () => {
    const { annotations, calls } = setup();
    annotations.openPopup(popupOn(null));

    await annotations.resolvePopup();
    await annotations.deletePopup();

    expect(calls).toEqual([]);
  });
});

describe("changing an annotation from the list", () => {
  test("a pending one is resolved", async () => {
    const { annotations, calls } = setup(() => json({}));

    await annotations.toggle(note(5));

    expect(calls[0].body).toEqual({ status: "resolved" });
  });

  test("a resolved one is reopened", async () => {
    const { annotations, calls } = setup(() => json({}));

    await annotations.toggle(note(5, "resolved"));

    expect(calls[0].body).toEqual({ status: "pending" });
  });

  test("a deleted one is removed on the server and the list is loaded again", async () => {
    const { annotations, calls } = setup(() => json({}));

    await annotations.remove(note(5));

    expect(calls.map((call) => call.method)).toEqual(["DELETE", "GET"]);
  });
});

describe("the markdown", () => {
  test("is asked for all pending annotations", async () => {
    const { annotations, calls } = setup(() => new Response("- note"));

    const text = await annotations.markdown();

    expect([text, calls[0].url]).toEqual(["- note", "/_debugbar/annotations?format=markdown"]);
  });

  test("is asked for one annotation by its id", async () => {
    const { annotations, calls } = setup(() => new Response("- note"));

    await annotations.markdown(5);

    expect(calls[0].url).toBe("/_debugbar/annotations?format=markdown&id=5");
  });

  test("is null when the server refuses", async () => {
    const { annotations } = setup(() => new Response("no", { status: 403 }));

    expect(await annotations.markdown()).toBeNull();
  });
});
