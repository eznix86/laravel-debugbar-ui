import { readJson, type Api } from "~/api.ts";
import { componentOf } from "~/annotations/component-of.ts";
import { resolveElement } from "~/annotations/resolve-element.ts";
import { elementInfo, selectorOf } from "~/annotations/selector.ts";
import type { Store } from "~/store/create-store.ts";
import type { Annotation, PopupState } from "~/types/annotation.ts";

type Page = { href: string; pathname: string };

type Options = { store: Store; api: Api; host?: Element | null; page?: () => Page };

export const notSavedText = "The note was not saved.";
export const notChangedText = "The change was not saved.";
export const emptyNoteText = "Write a note first.";

export function createAnnotations({ store, api, host = null, page = () => location }: Options) {
  const { state } = store;
  let loaded = "";
  let serial = 0;

  async function load(): Promise<void> {
    const response = await api.annotations();
    if (!response?.ok) return;
    let text: string;
    let list: unknown;
    try {
      text = await response.text();
      if (text === loaded) return;
      list = JSON.parse(text);
    } catch {
      return;
    }
    if (!Array.isArray(list)) return;
    loaded = text;
    state.annotations = list as Annotation[];
    store.notify();
  }

  async function written(request: Promise<Response | null>): Promise<Response | null> {
    const response = await request;
    if (response?.ok) await load();
    return response;
  }

  function openPopup(popup: Omit<PopupState, "serial">): void {
    state.popup = { ...popup, serial: (serial += 1) };
    store.notify();
  }

  function setPicking(on: boolean): void {
    state.picking = on;
    if (on) state.popup = null;
    store.notify();
  }

  function closePopup(): void {
    state.popup = null;
    store.notify();
  }

  async function messageOf(response: Response | null, fallback: string): Promise<string> {
    const body = response ? await readJson(response) : null;
    const message = (body as { message?: unknown } | null)?.message;
    return typeof message === "string" && message ? message : fallback;
  }

  return {
    host,
    page,
    load,
    openPopup,
    closePopup,
    setPicking,

    togglePicking: (): void => setPicking(!state.picking),

    resolve: (item: Pick<Annotation, "selector" | "element">): Element | null =>
      resolveElement(item, host),

    pick: (element: Element): void => {
      state.picking = false;
      openPopup({
        annotation: null,
        target: element,
        selector: selectorOf(element),
        element: elementInfo(element),
        component: componentOf(element),
      });
    },

    save: async (note: string): Promise<string | null> => {
      const { popup } = state;
      const text = note.trim();
      if (!popup || !text) return emptyNoteText;
      const { href, pathname } = page();
      const response = popup.annotation
        ? await written(api.updateAnnotation(popup.annotation.id, { note: text }))
        : await written(
            api.createAnnotation({
              note: text,
              url: href,
              path: pathname,
              selector: popup.selector,
              element: popup.element,
              request_id: state.page || 0,
              component: popup.component,
            }),
          );
      if (response?.ok) {
        closePopup();
        return null;
      }
      return messageOf(response, notSavedText);
    },

    resolvePopup: async (): Promise<string | null> => {
      const id = state.popup?.annotation?.id;
      if (!id) return null;
      const response = await written(api.updateAnnotation(id, { status: "resolved" }));
      if (!response?.ok) return notChangedText;
      closePopup();
      return null;
    },

    deletePopup: async (): Promise<string | null> => {
      const id = state.popup?.annotation?.id;
      if (!id) return null;
      const response = await written(api.deleteAnnotation(id));
      if (!response?.ok) return notChangedText;
      closePopup();
      return null;
    },

    toggle: async (item: Annotation): Promise<void> => {
      const status = item.status === "pending" ? "resolved" : "pending";
      await written(api.updateAnnotation(item.id, { status }));
    },

    remove: async (item: Annotation): Promise<void> => {
      await written(api.deleteAnnotation(item.id));
    },

    markdown: async (id?: number): Promise<string | null> => {
      const response = await api.annotationsMarkdown(id);
      if (!response?.ok) return null;
      try {
        return await response.text();
      } catch {
        return null;
      }
    },
  };
}

export type Annotations = ReturnType<typeof createAnnotations>;
