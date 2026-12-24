import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { ExplainPlan } from "~/tabs/queries/explain-plan.tsx";
import { barWith } from "~/testing/bar.tsx";
import type { ExplainState } from "~/store/state.ts";

const plan = ["Seq Scan on orders  (cost=0.00..1.00 rows=1 width=4)", "  Filter: (id = 1)"];

async function show(explain: ExplainState) {
  const { wrapper } = barWith({ record: undefined });
  return render(<ExplainPlan explain={explain} sql={'select * from "orders"'} />, { wrapper });
}

describe("the explain plan", () => {
  test("says it is explaining while it loads", async () => {
    const screen = await show({ loading: true });

    await expect.element(screen.getByText("Explaining…")).toBeVisible();
  });

  test("shows the error text of a failure", async () => {
    const screen = await show({ error: "Explain failed (502)." });

    await expect.element(screen.getByText("Explain failed (502).")).toBeVisible();
  });

  test("shows each line of the plan", async () => {
    const screen = await show({ plan });

    const text = screen.container.querySelector("pre")?.textContent;

    expect(text).toBe(plan.join("\n"));
  });

  test("offers the plan and the SQL to the visual explain site in a new tab", async () => {
    const screen = await show({ plan });
    const form = screen.container.querySelector("form") as HTMLFormElement;

    const sent = Object.fromEntries(new FormData(form));

    expect([form.method, form.action, form.target]).toEqual([
      "post",
      "https://explain.dalibo.com/new",
      "_blank",
    ]);
    expect(sent).toMatchObject({ plan: plan.join("\n"), query: 'select * from "orders"' });
    await expect.element(screen.getByRole("button", { name: "Visual explain ↗" })).toBeVisible();
  });

  test("shows plan text from the server as text, never as an element", async () => {
    const screen = await show({ plan: ['<img src=x onerror="window.__pwned=true">'] });

    expect(screen.container.querySelectorAll("img")).toHaveLength(0);
  });
});
