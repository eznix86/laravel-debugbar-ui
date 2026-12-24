import barCss from "~/styles/debugbar.css?inline";
import hostPageCss from "~/styles/host-page.css?inline";

function sheetOf(css: string): CSSStyleSheet {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);
  return sheet;
}

export type Host = { host: HTMLElement; shadow: ShadowRoot; root: HTMLElement };

export function createHost(): Host {
  const host = document.createElement("laravel-debugbar");
  host.style.setProperty("all", "initial", "important");
  const shadow = host.attachShadow({ mode: "open" });
  shadow.adoptedStyleSheets = [sheetOf(barCss)];
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheetOf(hostPageCss)];
  document.body.append(host);
  const root = document.createElement("div");
  root.id = "laravel-debugbar";
  shadow.append(root);
  return { host, shadow, root };
}
