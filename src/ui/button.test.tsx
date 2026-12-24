import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { Button } from "~/ui/button.tsx";

describe("button", () => {
  test("reports a click", async () => {
    let clicks = 0;
    const screen = await render(<Button onClick={() => (clicks += 1)}>Refresh</Button>);

    await screen.getByRole("button", { name: "Refresh" }).click();

    expect(clicks).toBe(1);
  });

  test("an icon button is found by its aria-label", async () => {
    const screen = await render(<Button icon="settings" aria-label="Settings" />);

    await expect.element(screen.getByRole("button", { name: "Settings" })).toBeVisible();
  });

  test("a disabled button does not report a click", async () => {
    let clicks = 0;
    const screen = await render(
      <Button disabled onClick={() => (clicks += 1)}>
        Save
      </Button>,
    );

    await screen.getByRole("button", { name: "Save" }).click({ force: true });

    expect(clicks).toBe(0);
  });

  test("a loading button is disabled", async () => {
    const screen = await render(<Button loading>Save</Button>);

    await expect.element(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  test("a pressed button says so to assistive tools", async () => {
    const screen = await render(<Button pressed>Duplicates only</Button>);

    await expect
      .element(screen.getByRole("button", { name: "Duplicates only" }))
      .toHaveAttribute("aria-pressed", "true");
  });

  test("a button with no pressed value is not a toggle", async () => {
    const screen = await render(<Button>Save</Button>);

    await expect
      .element(screen.getByRole("button", { name: "Save" }))
      .not.toHaveAttribute("aria-pressed");
  });

  test("is not a submit button inside a form", async () => {
    let submitted = 0;
    const screen = await render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submitted += 1;
        }}
      >
        <Button>Save</Button>
      </form>,
    );

    await screen.getByRole("button", { name: "Save" }).click();

    expect(submitted).toBe(0);
  });
});
