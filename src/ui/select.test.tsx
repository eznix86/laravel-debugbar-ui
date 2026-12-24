import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { Select } from "~/ui/select.tsx";

const options = (
  <>
    <option value="">All levels</option>
    <option value="WARN">WARN</option>
  </>
);

describe("select", () => {
  test("is found by its accessible name as a combobox", async () => {
    const screen = await render(<Select aria-label="Level">{options}</Select>);

    await expect.element(screen.getByRole("combobox", { name: "Level" })).toBeVisible();
  });

  test("reports the chosen option", async () => {
    const chosen: string[] = [];
    const screen = await render(
      <Select aria-label="Level" onChange={(event) => chosen.push(event.currentTarget.value)}>
        {options}
      </Select>,
    );

    await screen.getByRole("combobox").selectOptions("WARN");

    expect(chosen).toEqual(["WARN"]);
  });

  test("shows the value it is given", async () => {
    const screen = await render(
      <Select aria-label="Level" value="WARN">
        {options}
      </Select>,
    );

    await expect.element(screen.getByRole("combobox")).toHaveValue("WARN");
  });
});
