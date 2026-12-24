import { afterEach, describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { Pins } from "~/layouts/annotation-layer/pins.tsx";
import { anAnnotation, barWith } from "~/testing/bar.tsx";

const pin = (id: number, number = id, extra = {}) => ({
  id,
  number,
  note: `note ${id}`,
  left: 100,
  top: 50,
  hidden: false,
  ...extra,
});

function show(pins: ReturnType<typeof pin>[]) {
  const { wrapper, store } = barWith();
  store.state.annotations = pins.map((item) => anAnnotation({ id: item.id, selector: "#target" }));
  return render(<Pins pins={pins} />, { wrapper }).then((screen) => ({ screen, store }));
}

function addTarget() {
  const target = document.createElement("h1");
  target.id = "target";
  target.textContent = "Orders";
  document.body.append(target);
  return target;
}

afterEach(() => {
  document.getElementById("target")?.remove();
});

describe("the pins", () => {
  test("shows a numbered button for each pin", async () => {
    const { screen } = await show([pin(1, 1), pin(2, 2)]);

    await expect
      .element(screen.getByRole("button", { name: "Annotation 2" }))
      .toHaveTextContent("2");
  });

  test("the title of a pin is the note", async () => {
    const { screen } = await show([pin(1)]);

    await expect
      .element(screen.getByRole("button", { name: "Annotation 1" }))
      .toHaveAttribute("title", "note 1");
  });

  test("shows a note with markup as text", async () => {
    const hostile = '<img src=x onerror="window.pwned = true">';
    const { screen } = await show([pin(1, 1, { note: hostile })]);

    await expect
      .element(screen.getByRole("button", { name: "Annotation 1" }))
      .toHaveAttribute("title", hostile);
    expect(screen.container.querySelector("img")).toBeNull();
  });

  test("a hidden pin is not shown", async () => {
    const { screen } = await show([pin(1, 1, { hidden: true })]);

    await expect
      .element(screen.getByRole("button", { name: "Annotation 1", includeHidden: true }))
      .not.toBeVisible();
  });

  test("a click opens the popup for the element of that annotation", async () => {
    const target = addTarget();
    const { screen, store } = await show([pin(1)]);

    await screen.getByRole("button", { name: "Annotation 1" }).click();

    expect(store.state.popup?.target).toBe(target);
    expect(store.state.popup?.annotation?.id).toBe(1);
  });

  test("a click does nothing when the element is not on the page any more", async () => {
    const { screen, store } = await show([pin(1)]);

    await screen.getByRole("button", { name: "Annotation 1" }).click();

    expect(store.state.popup).toBeNull();
  });
});
