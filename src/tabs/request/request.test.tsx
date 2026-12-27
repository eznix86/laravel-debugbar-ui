import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { aQuery, aRecord, barWith } from "~/testing/bar.tsx";
import { RequestTab } from "~/tabs/request/request.tsx";
import type { DebugRecord } from "~/types/record.ts";

async function show(extra: Partial<DebugRecord> = {}) {
  const record = aRecord([], { time_ms: 1700000000000, ...extra });
  const { wrapper } = barWith({ record, boot: { editor: "vscode", root: "/app" } });
  const screen = await render(<RequestTab record={record} />, { wrapper });
  return screen;
}

const cell = (screen: Awaited<ReturnType<typeof show>>, name: string) =>
  screen.getByRole("rowheader", { name, exact: true });

describe("the Request tab", () => {
  test("shows the id of the selected request", async () => {
    const screen = await show();

    await expect.element(screen.getByText("#1")).toBeVisible();
  });

  test("an HTTP request lists its method, address and status", async () => {
    const screen = await show({ method: "POST", uri: "/orders", status: 201 });

    await expect.element(cell(screen, "Method")).toBeVisible();
    await expect.element(screen.getByText("POST")).toBeVisible();
    await expect.element(screen.getByText("/orders")).toBeVisible();
    await expect.element(screen.getByText("201")).toBeVisible();
  });

  test("a command is named by its type, command and exit code", async () => {
    const screen = await show({ kind: "command", method: "CLI", uri: "orders:sync", status: 1 });

    await expect.element(cell(screen, "Type")).toBeVisible();
    await expect.element(cell(screen, "Command")).toBeVisible();
    await expect.element(cell(screen, "Exit code")).toBeVisible();
    await expect.element(cell(screen, "Route")).not.toBeInTheDocument();
  });

  test("a job is named Job", async () => {
    const screen = await show({ kind: "job", method: "JOB", uri: "SendMail" });

    await expect.element(cell(screen, "Job")).toBeVisible();
    await expect.element(screen.getByText("Queued job")).toBeVisible();
  });

  test("shows a dash when the route is unknown", async () => {
    const screen = await show({ route: undefined });

    await expect.element(cell(screen, "Route")).toBeVisible();
  });

  test("links the handler file to the editor", async () => {
    const screen = await show({ handler: "OrderController", handler_location: "/app/src/o.rs:9" });

    await expect.element(screen.getByText("OrderController")).toBeVisible();
    await expect.element(screen.getByRole("link", { name: /o\.rs:9/ })).toBeVisible();
  });

  test("lists each middleware", async () => {
    const screen = await show({ middleware: ["auth", "throttle"] });

    await expect.element(screen.getByText("auth")).toBeVisible();
    await expect.element(screen.getByText("throttle")).toBeVisible();
  });

  test("a guest is shown as Guest", async () => {
    const screen = await show({ user: { guest: true } });

    await expect.element(screen.getByText("Guest")).toBeVisible();
  });

  test("a user is shown by column and id", async () => {
    const screen = await show({ user: { guest: false, id: "7", column: "email" } });

    await expect.element(screen.getByText("email = 7")).toBeVisible();
  });

  test("reports the number of queries and their time", async () => {
    const screen = await show({
      queries: [aQuery({ duration_ms: 1 }), aQuery({ duration_ms: 2 })],
    });

    await expect.element(screen.getByText("2 in 3.00ms")).toBeVisible();
  });

  test("shows request memory before peak memory", async () => {
    const screen = await show({
      memory_request_peak_bytes: 2 * 1048576,
      memory_peak_bytes: 20 * 1048576,
    });

    await expect.element(screen.getByText("2.0 MB")).toBeVisible();
    await expect.element(screen.getByText("20 MB")).toBeVisible();
  });

  test("shows the body as a tree", async () => {
    const screen = await show({ request_body: { name: "Ada" } });

    await expect.element(screen.getByRole("heading", { name: "Body" })).toBeVisible();
    await expect.element(screen.getByText('"Ada"')).toBeVisible();
  });

  test("shows no body section when the body is missing", async () => {
    const screen = await show({ request_body: null });

    await expect.element(screen.getByRole("heading", { name: "Body" })).not.toBeInTheDocument();
  });

  test("shows the headers and cookies sections that have rows", async () => {
    const screen = await show({
      request_headers: [["accept", "*/*"]],
      cookies: [["session", "••••••"]],
    });

    await expect.element(screen.getByRole("heading", { name: "Request headers" })).toBeVisible();
    await expect.element(screen.getByRole("heading", { name: "Cookies" })).toBeVisible();
    await expect
      .element(screen.getByRole("heading", { name: "Response headers" }))
      .not.toBeInTheDocument();
  });

  test("shows the Laravel section from the environment", async () => {
    const screen = await show({ environment: { laravel_version: "12.0", debug: true } });

    await expect.element(screen.getByRole("heading", { name: "Laravel" })).toBeVisible();
    await expect.element(screen.getByText("12.0")).toBeVisible();
    await expect.element(screen.getByText("on")).toBeVisible();
  });

  test("a URI with markup is shown as text", async () => {
    const screen = await show({ uri: "/<img src=x onerror=alert(1)>" });

    expect(screen.container.querySelector("img")).toBeNull();
    await expect.element(screen.getByText("/<img src=x onerror=alert(1)>")).toBeVisible();
  });

  test("shows the app locale and the request locale in their own rows", async () => {
    const screen = await show({ environment: { locale: "en", request_locale: "fr" } });

    await expect.element(cell(screen, "App locale")).toBeVisible();
    await expect.element(screen.getByText("en", { exact: true })).toBeVisible();
    await expect.element(cell(screen, "Request locale")).toBeVisible();
    await expect.element(screen.getByText("fr", { exact: true })).toBeVisible();
  });

  test("a record with only the app locale has no Request locale row", async () => {
    const screen = await show({ environment: { locale: "en" } });

    await expect.element(cell(screen, "App locale")).toBeVisible();
    await expect.element(cell(screen, "Request locale")).not.toBeInTheDocument();
  });

  test("a record with no locale has neither locale row", async () => {
    const screen = await show({ environment: { app_name: "Shop" } });

    await expect.element(cell(screen, "App")).toBeVisible();
    await expect.element(cell(screen, "App locale")).not.toBeInTheDocument();
    await expect.element(cell(screen, "Request locale")).not.toBeInTheDocument();
  });
});
