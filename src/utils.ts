import type { VNode } from "preact";
import render from "preact-render-to-string/jsx";

export const xmlHeader = `<?xml version="1.0" encoding="utf-8"?>`;

/** characters XML forbids even when escaped */
const invalidXml =
  /[^\t\n\r\u{20}-\u{d7ff}\u{e000}-\u{fffd}\u{10000}-\u{10ffff}]/gu;

/** remove characters that can't appear in xml */
export function stripInvalid(text: string): string {
  return text.replace(invalidXml, "");
}

export function renderToXml(node: VNode): string {
  // the renderer leaves > alone, but xml forbids ]]> in text; dropping a
  // character can create one, so this has to come second
  return stripInvalid(
    render(node, null, { xml: true, pretty: false }),
  ).replaceAll("]]>", "]]&gt;");
}
