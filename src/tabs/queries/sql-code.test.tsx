import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { SqlCode } from "~/tabs/queries/sql-code.tsx";

describe("the SQL code", () => {
  test("shows the query text as it is", async () => {
    const screen = await render(<SqlCode sql={'select "id" from "users"'} format={false} />);

    await expect.element(screen.getByText('select "id" from "users"')).toBeVisible();
  });

  test("puts each clause on its own line when formatting is on", async () => {
    const screen = await render(<SqlCode sql={'select "id" from "users" limit 5'} format />);

    const text = screen.container.querySelector("code")?.textContent;

    expect(text).toBe('select "id"\nfrom "users"\nlimit 5');
  });

  test("shows markup in a query as text, never as an element", async () => {
    const screen = await render(
      <SqlCode sql={`select '<img src=x onerror="window.__pwned=true">'`} format={false} />,
    );

    expect(screen.container.querySelectorAll("img")).toHaveLength(0);
    await expect.element(screen.getByText(/<img src=x/)).toBeVisible();
  });
});
