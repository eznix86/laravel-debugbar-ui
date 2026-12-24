import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { createApi } from "~/api.ts";
import { barWith } from "~/testing/bar.tsx";
import { ForgetButton } from "~/tabs/activity/forget-button.tsx";

const target = { store: "redis", key: "user:1" };

function answering(status: number, body: unknown) {
  const calls: string[] = [];
  const send = async (url: string) => {
    calls.push(url);
    return new Response(JSON.stringify(body), { status });
  };
  return { api: createApi(send, "/_debugbar"), calls };
}

describe("the Forget button", () => {
  test("asks the API to forget the key", async () => {
    const { api, calls } = answering(200, { forgotten: true });
    const { wrapper } = barWith({ api });
    const screen = await render(<ForgetButton target={target} />, { wrapper });

    await screen.getByRole("button", { name: "Forget" }).click();

    await expect.poll(() => calls).toEqual(["/_debugbar/cache?key=user%3A1&store=redis"]);
  });

  test.each([
    [200, { forgotten: true }, "Forgotten"],
    [200, { forgotten: false }, "Not in cache"],
    [403, {}, "Not allowed"],
    [500, {}, "Failed"],
  ])("answer %i %j shows %s in place of the button", async (status, body, text) => {
    const { api } = answering(status, body);
    const { wrapper } = barWith({ api });
    const screen = await render(<ForgetButton target={target} />, { wrapper });

    await screen.getByRole("button", { name: "Forget" }).click();

    await expect.element(screen.getByText(text)).toBeVisible();
    await expect.element(screen.getByRole("button", { name: "Forget" })).not.toBeInTheDocument();
  });

  test("shows a result that is already known without a button", async () => {
    const { wrapper, store } = barWith();
    store.state.forgotten.set("redis\u0000user:1", true);

    const screen = await render(<ForgetButton target={target} />, { wrapper });

    await expect.element(screen.getByText("Forgotten")).toBeVisible();
  });
});
