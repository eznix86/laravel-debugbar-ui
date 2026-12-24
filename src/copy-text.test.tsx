import { afterEach, describe, expect, test } from "vite-plus/test";

import { copyText } from "~/copy-text.ts";
import { fill } from "~/testing/dom.ts";

function fakeClipboard(fails = false) {
  const written: string[] = [];
  return {
    written,
    writeText: async (text: string) => {
      if (fails) throw new Error("denied");
      written.push(text);
    },
  };
}

function fakeCommand(works = true) {
  const seen: { command: string; value: string | undefined; inShadow: boolean }[] = [];
  return {
    seen,
    run: (command: string) => {
      const field = document.activeElement?.shadowRoot?.activeElement ?? document.activeElement;
      seen.push({
        command,
        value: field instanceof HTMLTextAreaElement ? field.value : undefined,
        inShadow: document.querySelector("textarea") === null,
      });
      return works;
    },
  };
}

function aShadowHost() {
  const host = document.createElement("div");
  const shadow = host.attachShadow({ mode: "open" });
  fill(shadow, '<div id="bar"><input aria-label="Search"><button>Copy</button></div>');
  document.body.append(host);
  return { host, shadow, inside: shadow.getElementById("bar")! };
}

afterEach(() => {
  document.body.replaceChildren();
});

describe("copyText with a clipboard", () => {
  test("writes the text to the clipboard", async () => {
    const clipboard = fakeClipboard();

    await copyText("abc", { clipboard });

    expect(clipboard.written).toEqual(["abc"]);
  });

  test("says it worked", async () => {
    const worked = await copyText("abc", { clipboard: fakeClipboard() });

    expect(worked).toBe(true);
  });

  test("does not touch the page selection when the clipboard works", async () => {
    const command = fakeCommand();

    await copyText("abc", { clipboard: fakeClipboard(), execCommand: command.run });

    expect(command.seen).toEqual([]);
  });
});

describe("copyText without a clipboard, as on a plain http page", () => {
  test("copies with the copy command", async () => {
    const command = fakeCommand();

    await copyText("abc", { clipboard: null, execCommand: command.run });

    expect(command.seen.map((call) => call.command)).toEqual(["copy"]);
  });

  test("selects the text in a field before the command runs", async () => {
    const command = fakeCommand();

    await copyText("abc", { clipboard: null, execCommand: command.run });

    expect(command.seen.map((call) => call.value)).toEqual(["abc"]);
  });

  test("says it worked when the command worked", async () => {
    const worked = await copyText("abc", { clipboard: null, execCommand: fakeCommand().run });

    expect(worked).toBe(true);
  });

  test("says it failed when the command did not work", async () => {
    const worked = await copyText("abc", { clipboard: null, execCommand: fakeCommand(false).run });

    expect(worked).toBe(false);
  });

  test("says it failed when the command throws", async () => {
    const execCommand = () => {
      throw new Error("blocked");
    };

    const worked = await copyText("abc", { clipboard: null, execCommand });

    expect(worked).toBe(false);
  });

  test("leaves no field behind", async () => {
    const { shadow, inside } = aShadowHost();

    await copyText("abc", { clipboard: null, within: inside, execCommand: fakeCommand().run });

    expect(shadow.querySelector("textarea")).toBeNull();
    expect(document.querySelector("textarea")).toBeNull();
  });

  test("keeps the field inside the shadow root, not in the host page", async () => {
    const { inside } = aShadowHost();
    const command = fakeCommand();

    await copyText("abc", { clipboard: null, within: inside, execCommand: command.run });

    expect(command.seen.map((call) => call.inShadow)).toEqual([true]);
  });

  test("gives the focus back to the element that had it", async () => {
    const { shadow, inside } = aShadowHost();
    shadow.querySelector("input")!.focus();

    await copyText("abc", { clipboard: null, within: inside, execCommand: fakeCommand().run });

    expect(shadow.activeElement?.localName).toBe("input");
  });

  test("gives the focus back to a field of the host page", async () => {
    const field = document.createElement("input");
    document.body.append(field);
    field.focus();

    await copyText("abc", { clipboard: null, execCommand: fakeCommand().run });

    expect(document.activeElement).toBe(field);
  });

  test("keeps the text the user had selected on the page", async () => {
    const paragraph = document.createElement("p");
    paragraph.textContent = "Order list";
    document.body.append(paragraph);
    getSelection()?.selectAllChildren(paragraph);

    await copyText("abc", { clipboard: null, execCommand: fakeCommand().run });

    expect(getSelection()?.toString()).toBe("Order list");
  });
});

describe("copyText when the clipboard refuses", () => {
  test("falls back to the copy command", async () => {
    const command = fakeCommand();

    const worked = await copyText("abc", {
      clipboard: fakeClipboard(true),
      execCommand: command.run,
    });

    expect(worked).toBe(true);
    expect(command.seen.map((call) => call.value)).toEqual(["abc"]);
  });

  test("says it failed when the command fails too", async () => {
    const worked = await copyText("abc", {
      clipboard: fakeClipboard(true),
      execCommand: fakeCommand(false).run,
    });

    expect(worked).toBe(false);
  });
});
