import type { DebugRecord } from "~/dev/records.ts";

type Made = {
  sql: string;
  bindings: string[];
  duration_ms: number;
  origin: string;
  duplicate?: boolean;
};

const orders = "app/Http/Controllers/OrderController.php";

const singles: Made[] = (
  [
    ['select * from "sessions" where "id" = $1 limit 1', ["s1"], 0.9],
    ['select * from "users" where "id" = $1 limit 1', ["42"], 1.1],
    ['select * from "roles" where "user_id" = $1', ["42"], 0.8],
    ['select * from "permissions" where "role_id" in ($1, $2)', ["1", "3"], 1.3],
    ['select count(*) from "orders" where "user_id" = $1', ["42"], 2.4],
    ['select * from "orders" where "user_id" = $1 order by "id" desc limit 170', ["42"], 6.2],
    ['select count(*) from "wishlists" where "user_id" = $1', ["42"], 0.7],
    ['select * from "currencies" where "active" = true', [], 0.6],
    ['select * from "countries" order by "name"', [], 3.1],
    ['select sum("total") from "orders" where "user_id" = $1', ["42"], 2.8],
    ['select * from "coupons" where "code" = $1', ["SPRING"], 0.5],
    ['select * from "banners" where "placement" = $1', ["orders"], 0.6],
    ['select * from "menus" where "name" = $1', ["main"], 0.4],
    ['select * from "notifications" where "user_id" = $1 and "read_at" is null', ["42"], 1.9],
    ['select count(*) from "messages" where "to_id" = $1', ["42"], 0.8],
    ['select * from "audits" where "user_id" = $1 limit 5', ["42"], 1.4],
    ['update "users" set "last_seen_at" = $1 where "id" = $2', ["2023-11-14 22:13:20", "42"], 1.7],
    ['insert into "audits" ("user_id", "event") values ($1, $2)', ["42", "orders.viewed"], 0.9],
  ] satisfies [string, string[], number][]
).map(([sql, bindings, duration_ms], index) => ({
  sql,
  bindings,
  duration_ms,
  origin: `app/Http/Middleware/Context${index}.php:${20 + index}`,
}));

const repeated = [
  { sql: 'select * from "order_lines" where "order_id" = $1', base: 0.4, line: 48, every: 1 },
  { sql: 'select * from "products" where "id" = $1 limit 1', base: 0.3, line: 52, every: 1 },
  { sql: 'select "name" from "categories" where "id" = $1', base: 0.25, line: 57, every: 5 },
];

const settings = {
  sql: 'select * from "settings" where "key" = $1',
  bindings: ["currency"],
  duration_ms: 0.35,
  duplicate: true,
};

const carts = {
  sql: 'select count(*) from "carts" where "user_id" = $1',
  bindings: ["42"],
  duration_ms: 0.7,
  duplicate: true,
};

function loopQueries(): Made[] {
  const made: Made[] = [];
  for (let turn = 0; turn < 170; turn += 1) {
    for (const [shape, { sql, base, line, every }] of repeated.entries()) {
      if (turn % 5 === 4 && every === 5) continue;
      made.push({
        sql,
        bindings: [String(shape * 10000 + 1000 + turn)],
        duration_ms: base + ((turn * 7) % 5) * 0.02,
        origin: `${orders}:${line}`,
      });
    }
  }
  return made;
}

function interleave(loop: Made[]): Made[] {
  const made = [...loop];
  singles.forEach((single, position) => {
    made.splice(position * 6, 0, single);
  });
  [60, 140, 250, 360].forEach((at) => made.splice(at, 0, { ...settings, origin: `${orders}:30` }));
  [200, 330].forEach((at) => made.splice(at, 0, { ...carts, origin: `${orders}:35` }));
  return made;
}

export function manyQueries(base: DebugRecord): DebugRecord {
  const template = base.queries[0] as Record<string, unknown>;
  const before = 2;
  let clock = before;
  const queries = interleave(loopQueries()).map((made) => {
    const start = clock;
    clock += made.duration_ms + 0.05;
    return {
      ...template,
      sql: made.sql,
      bindings: made.bindings,
      bindings_hidden: false,
      origin: made.origin,
      location: "vendor/laravel/framework/src/Illuminate/Database/Connection.php:408",
      backtrace: [made.origin, `${orders}:12`, "app/Http/Kernel.php:30"],
      start_ms: start,
      duration_ms: made.duration_ms,
      duplicate: made.duplicate ?? false,
      slow: false,
    };
  });
  const end = Math.ceil(clock + 40);
  const after = end - 3;
  const phase = (kind: string, detail: string, start_ms: number, until: number) => ({
    kind,
    detail,
    start_ms,
    duration_ms: until - start_ms,
    includes: [],
  });
  return {
    ...base,
    id: 1700000000000500,
    uri: "/many-queries",
    route: "/many-queries",
    duration_ms: end,
    phases: [
      phase("middleware", "before", 0, before),
      phase("handler", "app/handlers/orders.Index", before, after),
      phase("middleware", "after", after, end),
    ],
    activity: base.activity.map((entry, index) => ({
      ...entry,
      at_ms: after - 10 + index * 5,
    })),
    queries,
  };
}

type Shape = {
  sql: string;
  bindings: string[];
  connection: string;
  duration_ms: number;
  origin: string;
  location?: string;
  frames?: number;
  slow?: boolean;
  duplicate?: boolean;
  hidden?: boolean;
  explainable?: boolean;
  runnable?: boolean;
};

const shapes: Shape[] = [
  {
    sql: 'select "id", "name" from "users" order by "id" desc limit 5',
    bindings: [],
    connection: "default",
    duration_ms: 1.2,
    origin: "app/Http/UsersController.php:21",
  },
  {
    sql: "select o.id, o.total from orders o inner join users u on u.id = o.user_id where o.status = 'paid' and o.total > $1 order by o.id desc limit 10",
    bindings: ["100"],
    connection: "default",
    duration_ms: 48.5,
    origin: "app/Http/OrdersController.php:33",
    location: "app/Models/Order.php:90",
    frames: 5,
    slow: true,
  },
  {
    sql: 'update "orders" set "status" = $1 where "id" = $2',
    bindings: [],
    connection: "default",
    duration_ms: 0.6,
    origin: "app/Http/OrdersController.php:40",
    hidden: true,
  },
  {
    sql: 'select count(*) from "jobs"',
    bindings: [],
    connection: "replica",
    duration_ms: 2.1,
    origin: "app/Http/StatsController.php:12",
    runnable: false,
  },
  {
    sql: 'select * from "settings"',
    bindings: [],
    connection: "replica",
    duration_ms: 0.4,
    origin: "app/Http/StatsController.php:15",
    explainable: false,
    runnable: false,
  },
  {
    sql: 'select * from "orders" where "id" = $1',
    bindings: ["7"],
    connection: "default",
    duration_ms: 0.8,
    origin: "app/Http/OrdersController.php:50",
    duplicate: true,
  },
  {
    sql: 'select * from "orders" where "id" = $1',
    bindings: ["7"],
    connection: "default",
    duration_ms: 0.7,
    origin: "app/Http/OrdersController.php:51",
    duplicate: true,
  },
];

export function mixedQueries(base: DebugRecord): DebugRecord {
  const template = base.queries[0] as Record<string, unknown>;
  let clock = 1;
  const queries = shapes.map((shape) => {
    const start = clock;
    clock += shape.duration_ms + 1;
    const location = shape.location ?? shape.origin;
    return {
      ...template,
      sql: shape.sql,
      bindings: shape.bindings,
      bindings_hidden: shape.hidden ?? false,
      origin: shape.origin,
      location,
      backtrace: Array.from({ length: shape.frames ?? 1 }, (_, frame) =>
        frame ? `app/Support/Frame${frame}.php:${10 + frame}` : shape.origin,
      ),
      connection: shape.connection,
      explainable: shape.explainable ?? true,
      runnable: shape.runnable ?? true,
      start_ms: start,
      duration_ms: shape.duration_ms,
      duplicate: shape.duplicate ?? false,
      slow: shape.slow ?? false,
    };
  });
  return {
    ...base,
    id: 1700000000000501,
    uri: "/queries-mixed",
    route: "/queries-mixed",
    duration_ms: clock + 4,
    queries,
  };
}
