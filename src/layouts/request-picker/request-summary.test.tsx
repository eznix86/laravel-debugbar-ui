import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { RequestSummary } from "~/layouts/request-picker/request-summary.tsx";
import { aRecord } from "~/testing/bar.tsx";

describe("a request summary", () => {
  test("shows the status, method, address and time", async () => {
    const screen = await render(
      <RequestSummary record={aRecord([], { status: 404, method: "POST", uri: "/cart" })} />,
    );

    await expect.element(screen.getByText("404")).toBeVisible();
    await expect.element(screen.getByText("POST")).toBeVisible();
    await expect.element(screen.getByText("/cart")).toBeVisible();
    await expect.element(screen.getByText("12ms")).toBeVisible();
  });

  test("shows the route when it differs from the address", async () => {
    const screen = await render(
      <RequestSummary record={aRecord([], { uri: "/orders/5", route: "/orders/{id}" })} />,
    );

    await expect.element(screen.getByTitle("Route")).toHaveTextContent("/orders/{id}");
  });

  test("hides the route when it is the address", async () => {
    const screen = await render(
      <RequestSummary record={aRecord([], { uri: "/orders", route: "/orders" })} />,
    );

    await expect.element(screen.getByTitle("Route")).not.toBeInTheDocument();
  });

  test("shows the request memory when the record has it", async () => {
    const screen = await render(
      <RequestSummary
        record={aRecord([], { memory_request_peak_bytes: 2097152, memory_peak_bytes: 31457280 })}
      />,
    );

    await expect.element(screen.getByTitle("Request memory")).toHaveTextContent("·2.0 MB");
    await expect.element(screen.getByTitle("Peak memory")).not.toBeInTheDocument();
  });

  test("shows the peak memory when there is no request memory", async () => {
    const screen = await render(
      <RequestSummary record={aRecord([], { memory_peak_bytes: 31457280 })} />,
    );

    await expect.element(screen.getByTitle("Peak memory")).toHaveTextContent("·30 MB");
  });

  test("an address with markup is shown as text", async () => {
    const screen = await render(
      <RequestSummary record={aRecord([], { uri: "/<img src=x onerror=alert(1)>" })} />,
    );

    expect(screen.container.querySelector("img")).toBeNull();
    await expect.element(screen.getByText("/<img src=x onerror=alert(1)>")).toBeVisible();
  });
});
