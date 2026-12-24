import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { ToggleField } from "~/layouts/settings/toggle-field.tsx";

describe("a toggle field", () => {
  test("is a checkbox named by its label", async () => {
    const screen = await render(
      <ToggleField label="Poll for new requests" checked={false} onCheckedChange={() => {}} />,
    );

    await expect
      .element(screen.getByRole("checkbox", { name: "Poll for new requests" }))
      .toBeVisible();
  });

  test("shows its hint", async () => {
    const screen = await render(
      <ToggleField
        label="Poll"
        hint="Every 2 seconds."
        checked={false}
        onCheckedChange={() => {}}
      />,
    );

    await expect.element(screen.getByText("Every 2 seconds.")).toBeVisible();
  });

  test("is checked when told so", async () => {
    const screen = await render(<ToggleField label="Poll" checked onCheckedChange={() => {}} />);

    await expect.element(screen.getByRole("checkbox")).toBeChecked();
  });

  test("reports the new value when clicked", async () => {
    const values: boolean[] = [];
    const screen = await render(
      <ToggleField label="Poll" checked={false} onCheckedChange={(value) => values.push(value)} />,
    );

    await screen.getByRole("checkbox").click();

    expect(values).toEqual([true]);
  });
});
