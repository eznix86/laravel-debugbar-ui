import { installFakeApi, type Mode } from "~/dev/fake-api.ts";
import { hostCss, hostPage, hosts, type Host } from "~/dev/hosts.ts";
import { recordNames } from "~/dev/records.ts";
import { start } from "~/start.tsx";

const modes: Mode[] = ["ok", "slow", "failing"];

const params = new URLSearchParams(location.search);
const pick = <T extends string>(name: string, options: readonly T[]): T => {
  const value = params.get(name) as T | null;
  return value && options.includes(value) ? value : options[0];
};

const record = pick("record", recordNames);
const page = pick<Host>("page", hosts);
const api = pick<Mode>("api", modes);

function select(name: string, options: readonly string[], current: string) {
  const items = options
    .map((option) => `<option ${option === current ? "selected" : ""}>${option}</option>`)
    .join("");
  return `<label>${name} <select name="${name}">${items}</select></label>`;
}

const style = document.createElement("style");
style.textContent = hostCss[page];
document.head.append(style);

document.body.insertAdjacentHTML(
  "afterbegin",
  `<form id="dev-menu" method="get">
    ${select("record", recordNames, record)} ${select("page", hosts, page)} ${select("api", modes, api)}
    <button type="submit">Show</button>
  </form>${hostPage}`,
);

const boot = installFakeApi(record, api);
const language = params.get("language");
if (language) Object.assign(boot, { language });
if (params.get("bar") !== "off") {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href =
    params.get("css") === "missing"
      ? "http://127.0.0.1:1/debugbar.css"
      : "/src/styles/debugbar.css?direct";
  document.head.append(link);
  void start();
}
