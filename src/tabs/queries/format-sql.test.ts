import { describe, expect, test } from "vite-plus/test";

import { formatSql } from "~/tabs/queries/format-sql.ts";

describe("formatting SQL", () => {
  test("puts each clause on its own line", () => {
    const text = formatSql('select "id" from "users" where "id" = 1 order by "id" limit 5');

    expect(text).toBe('select "id"\nfrom "users"\nwhere "id" = 1\norder by "id"\nlimit 5');
  });

  test("puts and and or on an indented line", () => {
    const text = formatSql("select 1 where a = 1 and b = 2 or c = 3");

    expect(text).toBe("select 1\nwhere a = 1\n  and b = 2\n  or c = 3");
  });

  test("puts each kind of join on its own line", () => {
    const text = formatSql("select 1 from a inner join b on 1 left join c on 2");

    expect(text).toBe("select 1\nfrom a\ninner join b on 1\nleft join c on 2");
  });

  test("leaves quoted text untouched", () => {
    const text = formatSql(`select 'where a and b' from "from"`);

    expect(text).toBe(`select 'where a and b'\nfrom "from"`);
  });
});
