import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { ButtonGroup } from "~/ui/button-group.tsx";

const options = ["system", "light", "dark"] as const;

function show(value: (typeof options)[number], onValueChange: (value: string) => void = () => {}) {
  return render(
    <ButtonGroup
      label="Theme"
      name="theme"
      options={options}
      value={value}
      onValueChange={onValueChange}
    >
      {(option) => <span>{option}</span>}
    </ButtonGroup>,
  );
}

describe("button group", () => {
  test("is a group named by its label", async () => {
    const screen = await show("light");

    await expect.element(screen.getByRole("group", { name: "Theme" })).toBeVisible();
  });

  test("has one button for each option, named by option and name", async () => {
    const screen = await show("light");

    const names = screen
      .getByRole("button")
      .elements()
      .map((item) => item.getAttribute("aria-label"));

    expect(names).toEqual(["system theme", "light theme", "dark theme"]);
  });

  test("only the current option is pressed", async () => {
    const screen = await show("light");

    await expect
      .element(screen.getByRole("button", { name: "light theme" }))
      .toHaveAttribute("aria-pressed", "true");
    await expect
      .element(screen.getByRole("button", { name: "dark theme" }))
      .toHaveAttribute("aria-pressed", "false");
  });

  test("reports the option that was clicked", async () => {
    const chosen: string[] = [];
    const screen = await show("light", (option) => chosen.push(option));

    await screen.getByRole("button", { name: "dark theme" }).click();

    expect(chosen).toEqual(["dark"]);
  });

  test("shows what the children give for each option", async () => {
    const screen = await show("light");

    await expect.element(screen.getByText("system")).toBeVisible();
  });
});
