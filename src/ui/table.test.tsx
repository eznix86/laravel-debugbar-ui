import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { Table } from "~/ui/table.tsx";

describe("table", () => {
  test("shows its rows and cells", async () => {
    const screen = await render(
      <Table>
        <Table.Row>
          <Table.Cell>first</Table.Cell>
          <Table.Cell>second</Table.Cell>
        </Table.Row>
      </Table>,
    );

    await expect.element(screen.getByRole("row")).toHaveTextContent("firstsecond");
  });

  test("has one row per Table.Row", async () => {
    const screen = await render(
      <Table>
        <Table.Row>
          <Table.Cell>a</Table.Cell>
        </Table.Row>
        <Table.Row>
          <Table.Cell>b</Table.Cell>
        </Table.Row>
      </Table>,
    );

    expect(screen.getByRole("row").elements()).toHaveLength(2);
  });

  test("passes attributes to the row", async () => {
    const screen = await render(
      <Table>
        <Table.Row aria-label="Order 1">
          <Table.Cell>a</Table.Cell>
        </Table.Row>
      </Table>,
    );

    await expect.element(screen.getByRole("row", { name: "Order 1" })).toBeVisible();
  });

  test("shows cell text as text, not as HTML", async () => {
    const screen = await render(
      <Table>
        <Table.Row>
          <Table.Cell>{"<img src=x>"}</Table.Cell>
        </Table.Row>
      </Table>,
    );

    await expect.element(screen.getByRole("cell")).toHaveTextContent("<img src=x>");
    expect(screen.container.querySelector("img")).toBeNull();
  });

  test("a header cell names its row", async () => {
    const screen = await render(
      <Table>
        <Table.Row>
          <Table.Header>Status</Table.Header>
          <Table.Cell>200</Table.Cell>
        </Table.Row>
      </Table>,
    );

    await expect.element(screen.getByRole("rowheader", { name: "Status" })).toBeVisible();
  });

  test("shows the column names it is given", async () => {
    const screen = await render(
      <Table head={["Name", "Time"]}>
        <Table.Row>
          <Table.Cell>a</Table.Cell>
          <Table.Cell>b</Table.Cell>
        </Table.Row>
      </Table>,
    );

    await expect.element(screen.getByRole("columnheader", { name: "Time" })).toBeVisible();
  });

  test("has no column header row when it has no column names", async () => {
    const screen = await render(
      <Table>
        <Table.Row>
          <Table.Cell>a</Table.Cell>
        </Table.Row>
      </Table>,
    );

    await expect.element(screen.getByRole("columnheader")).not.toBeInTheDocument();
  });
});
