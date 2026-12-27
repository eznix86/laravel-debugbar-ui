import { Fragment, type ComponentChildren } from "preact";
import { megabytes, ms, size, statusOf } from "~/format.ts";
import { DataTree } from "~/tabs/data-tree.tsx";
import { FileLink } from "~/tabs/file-link.tsx";
import { PairsTable } from "~/tabs/request/pairs-table.tsx";
import { kindLabel, queryTime, uriLabel } from "~/tabs/request/request-facts.ts";
import { isRequest, type DebugRecord } from "~/types/record.ts";
import { CopyButton } from "~/ui/copy-button.tsx";
import { Table } from "~/ui/table.tsx";
import { useStore } from "~/use-store.ts";

function Row({ name, children }: { name: string; children: ComponentChildren }) {
  return (
    <Table.Row>
      <Table.Header>{name}</Table.Header>
      <Table.Cell>{children}</Table.Cell>
    </Table.Row>
  );
}

function Laravel({ record }: { record: DebugRecord }) {
  const env = record.environment;
  if (!env) return null;

  return (
    <>
      <h3 class="dbb-heading">Laravel</h3>
      <Table>
        <Row name="Version">{env.laravel_version ?? "-"}</Row>
        <Row name="App">{env.app_name ?? "-"}</Row>
        <Row name="Environment">{env.environment ?? "-"}</Row>
        <Row name="Debug">{env.debug ? "on" : "off"}</Row>
        {env.locale && <Row name="App locale">{env.locale}</Row>}
        {env.request_locale && <Row name="Request locale">{env.request_locale}</Row>}
        <Row name="URL">{env.url ?? "-"}</Row>
      </Table>
    </>
  );
}

export function RequestTab({ record }: { record: DebugRecord }) {
  const selected = useStore((state) => state.selected);
  const http = isRequest(record);
  const { user } = record;

  return (
    <>
      <Table>
        <Row name="ID">
          <span class="dbb-mono">{`#${selected}`}</span> <CopyButton text={String(selected)} />
        </Row>
        <Row name="Kind">{kindLabel(record.kind)}</Row>
        <Row name={http ? "Method" : "Type"}>{record.method}</Row>
        <Row name={uriLabel(record)}>{record.uri}</Row>
        {http && <Row name="Route">{record.route ? <code>{record.route}</code> : "-"}</Row>}
        {record.route_name && (
          <Row name="Route name">
            <code>{record.route_name}</code>
          </Row>
        )}
        {record.handler && (
          <Row name="Handler">
            <code>{record.handler}</code>
            {record.handler_location && (
              <>
                {" "}
                <span class="dbb-sub">
                  <FileLink location={record.handler_location} />
                </span>
              </>
            )}
          </Row>
        )}
        {record.middleware && record.middleware.length > 0 && (
          <Row name="Middleware">
            {record.middleware.map((name, index) => (
              <Fragment key={index}>
                {index > 0 && <br />}
                <code>{name}</code>
              </Fragment>
            ))}
          </Row>
        )}
        <Row name={http ? "Status" : "Exit code"}>
          <span class={`dbb-status ${statusOf(record)}`}>{record.status}</span>
        </Row>
        <Row name="Started">{record.time_ms ? new Date(record.time_ms).toLocaleString() : "-"}</Row>
        <Row name="Duration">{ms(record.duration_ms)}</Row>
        {record.memory_request_peak_bytes != null && (
          <Row name="Request memory">{size(record.memory_request_peak_bytes)}</Row>
        )}
        {record.memory_peak_bytes ? (
          <Row name="Peak memory">{megabytes(record.memory_peak_bytes)}</Row>
        ) : null}
        {user && (
          <Row name="Auth">
            {user.guest ? (
              "Guest"
            ) : (
              <span class="dbb-mono">{`${user.column ?? "id"} = ${user.id}`}</span>
            )}
          </Row>
        )}
        {http && <Row name="IP">{record.ip ? <span class="dbb-mono">{record.ip}</span> : "-"}</Row>}
        {http && <Row name="Inertia component">{record.inertia_component ?? "-"}</Row>}
        <Row name="Queries">{`${record.queries.length} in ${ms(queryTime(record))}`}</Row>
      </Table>
      <PairsTable heading="Details" pairs={record.details} />
      {record.request_body !== null && record.request_body !== undefined && (
        <>
          <h3 class="dbb-heading">Body</h3>
          <div class="dbb-json">
            <DataTree value={record.request_body} name="body" path="body" />
          </div>
        </>
      )}
      <PairsTable heading="Request headers" pairs={record.request_headers} masked />
      <PairsTable heading="Response headers" pairs={record.response_headers} masked />
      <PairsTable heading="Cookies" pairs={record.cookies} masked />
      <Laravel record={record} />
    </>
  );
}
