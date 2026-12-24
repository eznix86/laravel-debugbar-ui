export const hosts = ["plain", "reset", "aggressive", "dark"] as const;

export type Host = (typeof hosts)[number];

export const hostCss: Record<Host, string> = {
  plain: "",
  reset: `
*, ::before, ::after { box-sizing: border-box; border: 0 solid #e5e7eb; margin: 0; padding: 0; }
html { line-height: 1.5; font-family: ui-sans-serif, system-ui, sans-serif; }
h1, h2, h3 { font-size: inherit; font-weight: inherit; }
ol, ul { list-style: none; }
img, svg, video, table { display: block; }
table { border-collapse: collapse; text-indent: 0; border-color: inherit; }
button, input, select, textarea { font: inherit; color: inherit; background: transparent; border-radius: 0; }
button, [type='button'] { appearance: button; cursor: pointer; }
a { color: inherit; text-decoration: inherit; }
code, pre { font-family: ui-monospace, monospace; font-size: 1em; }
summary { display: list-item; }
`,
  aggressive: `
* { font-family: Georgia, serif !important; letter-spacing: 3px !important; text-transform: uppercase !important; line-height: 2.5 !important; box-sizing: content-box !important; }
div, span, p, a, li, td, th, label { color: #0a0 !important; background: #ff0 !important; margin: 7px !important; padding: 9px !important; }
button, input, select, textarea { border: 4px dashed red !important; border-radius: 20px !important; font-size: 30px !important; height: auto !important; width: auto !important; }
table, tr, td, th { display: block !important; float: left !important; }
svg { width: 80px !important; height: 80px !important; }
ul, ol { list-style: square !important; }
details, summary { display: block !important; }
`,
  dark: `
html, body { background: #111; color: #eee; color-scheme: dark; }
a { color: #8cf; }
`,
};

export const hostPage = `
<main class="host-page">
  <h1>Orders</h1>
  <p>The page content for the host page. It is plain HTML and is not part of the bar.</p>
  <ul><li>First order</li><li>Second order</li></ul>
  <table><tbody><tr><td>Order 1</td><td>Paid</td></tr></tbody></table>
  <form onsubmit="return false"><label>Search <input name="q" value="shoes"></label> <button type="submit">Search</button></form>
  <a href="#orders">Order list</a>
</main>`;
