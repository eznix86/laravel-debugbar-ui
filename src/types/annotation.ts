export type ElementInfo = {
  tag: string;
  text: string;
  id: string | null;
  classes: string[];
};

export type ComponentInfo = {
  framework: "vue" | "svelte" | "react";
  name: string;
  file: string | null;
};

export type Annotation = {
  id: number;
  status: string;
  note: string;
  path: string;
  selector: string;
  url?: string;
  element?: Partial<ElementInfo>;
  component?: ComponentInfo | null;
  page_file?: string;
  view_file?: string;
  request_id?: number;
};

export type PopupState = {
  serial: number;
  annotation: Annotation | null;
  target: Element;
  selector: string;
  element?: ElementInfo;
  component?: ComponentInfo | null;
};
