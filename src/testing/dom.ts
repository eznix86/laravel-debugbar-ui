export function fill(parent: ParentNode, html: string): void {
  parent.replaceChildren(document.createRange().createContextualFragment(html));
}
