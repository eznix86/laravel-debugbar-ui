const stylesheetName = /debugbar[^/]*\.css$/;
const giveUpAfter = 1500;

function documentStylesheet(): HTMLLinkElement | null {
  const links = document.querySelectorAll<HTMLLinkElement>('link[rel~="stylesheet"]');
  return (
    [...links].find((link) => stylesheetName.test(new URL(link.href, location.href).pathname)) ??
    null
  );
}

function settled(link: HTMLLinkElement): Promise<void> {
  if (link.sheet) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => resolve();
    link.addEventListener("load", done, { once: true });
    link.addEventListener("error", done, { once: true });
    setTimeout(done, giveUpAfter);
  });
}

export type Host = { host: HTMLElement; shadow: ShadowRoot; root: HTMLElement };

export async function createHost(): Promise<Host> {
  const host = document.createElement("laravel-debugbar");
  host.style.setProperty("all", "initial", "important");
  const shadow = host.attachShadow({ mode: "open" });
  const source = documentStylesheet();
  if (source) {
    const own = document.createElement("link");
    own.rel = "stylesheet";
    own.href = source.href;
    shadow.append(own);
    document.body.append(host);
    await Promise.all([settled(source), settled(own)]);
  } else {
    document.body.append(host);
  }
  const root = document.createElement("div");
  root.id = "laravel-debugbar";
  shadow.append(root);
  return { host, shadow, root };
}
