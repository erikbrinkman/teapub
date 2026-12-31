import { expect, spyOn, test } from "bun:test";
import { section } from "./section.js";

test("basic", () => {
  const sect = section({
    title: "Custom Title",
    content: "<h1>Title</h1><p>custom content</p>",
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).not.toContain("::");
  expect(sect).toContain("Custom Title");
  expect(sect).toContain("custom content");
});

test("uppercase tags", () => {
  const sect = section({
    title: "Custom Title",
    content: "<h1>Title</h1><P>custom content</P>",
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toContain("Custom Title");
  expect(sect).toContain("<p>custom content</p>");
});

test("lang threads onto html element", () => {
  const sect = section({
    title: "title",
    content: "<p>bonjour</p>",
    lang: "fr",
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toContain(`xml:lang="fr"`);
  expect(sect).toContain(`lang="fr"`);
  expect(sect).not.toContain(`lang="en"`);
});

test("lang defaults to en", () => {
  const sect = section({
    title: "title",
    content: "<p>hello</p>",
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toContain(`lang="en"`);
});

test("string escapes", () => {
  const sect = section({
    title: "title",
    content: "<p>escapes &amp; such!</p>",
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toContain("escapes &amp; such!");
});

test("class names", () => {
  const sect = section({
    title: "title",
    content: `<p class="first second">I have a class</p>`,
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toContain(`class="first second"`);
});

test("filtered attributes", () => {
  const sect = section({
    title: "title",
    content: `<p data-custom="filtered">I have a data</p>`,
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).not.toContain("filtered");
  expect(sect).toContain("<p>I have a data</p>");
});

test("image remapping", () => {
  const sect = section({
    title: "title",
    content: `<img src="remap" /><p src="remap">text</p>`,
    remapping: new Map([["remap", "remapped"]]),
    missingImage: "error",
  });
  expect(sect).toContain(`src="remapped"`);
  expect(sect).not.toContain(`p src="remapped"`);
});

test("encoded image src remapping", () => {
  const sect = section({
    title: "title",
    content: `<img src="https://re%22map" /><p src="remap">text</p>`,
    remapping: new Map([[`https://re"map`, "remapped"]]),
    missingImage: "error",
  });
  expect(sect).toContain(`src="remapped"`);
  expect(sect).not.toContain(`p src="remapped"`);
});

test("malformed encoded src doesn't crash", () => {
  // a bare `%` makes decodeURIComponent throw URIError; the raw src should be
  // used as the lookup key instead of crashing the whole render
  const sect = section({
    title: "title",
    content: `<img src="sale 100%.png" />`,
    remapping: new Map([["sale 100%.png", "remapped"]]),
    missingImage: "error",
  });
  expect(sect).toContain(`src="remapped"`);
});

test("malformed encoded src routes through policy", () => {
  const sect = section({
    title: "title",
    content: `<img src="100%.png" />`,
    remapping: new Map(),
    missingImage: "remove",
  });
  expect(sect).toContain("<body />");
  expect(sect).not.toContain("<img");
});

test("missing image error", () => {
  expect(() =>
    section({
      title: "title",
      content: `<img src="missing" />`,
      remapping: new Map(),
      missingImage: "error",
    }),
  ).toThrow("img src");
});

test("absent src normalizes to empty, not 'undefined'", () => {
  expect(() =>
    section({
      title: "title",
      content: `<img />`,
      remapping: new Map(),
      missingImage: "error",
    }),
  ).toThrow("img src '' wasn't in remapped items");
  const removed = section({
    title: "title",
    content: `<img />`,
    remapping: new Map(),
    missingImage: "remove",
  });
  expect(removed).not.toContain("<img");
});

test("missing image warn", () => {
  const spy = spyOn(console, "warn");
  section({
    title: "title",
    content: `<img src="missing" />`,
    remapping: new Map([["other", ""]]),
    missingImage: "warn",
  });
  expect(spy).toHaveBeenCalledTimes(1);
  expect(spy.mock.calls).toEqual([
    [
      "img src 'missing' wasn't in remapped items; the closest match was 'other'",
    ],
  ]);
});

test("missing image remove", () => {
  const sect = section({
    title: "title",
    content: `<img src="missing" />`,
    remapping: new Map(),
    missingImage: "remove",
  });
  expect(sect).toContain("<body />");
  expect(sect).not.toContain("<img");
});

test("missing image ignore", () => {
  const sect = section({
    title: "title",
    content: `<img src="missing" />`,
    remapping: new Map(),
    missingImage: "ignore",
  });
  expect(sect).toContain(`src="missing"`);
});

test("frame remapping", () => {
  const sect = section({
    title: "title",
    content: `<iframe src="remap" />`,
    remapping: new Map([["remap", "remapped"]]),
    missingImage: "error",
  });
  expect(sect).toContain(`src="remapped"`);
});

test("missing frame error", () => {
  expect(() =>
    section({
      title: "title",
      content: `<iframe src="missing" />`,
      remapping: new Map(),
      missingImage: "error",
    }),
  ).toThrow("iframe src");
});

test("missing iframe remove", () => {
  const sect = section({
    title: "title",
    content: `<iframe src="missing" />`,
    remapping: new Map(),
    missingImage: "remove",
  });
  expect(sect).toContain("<body />");
  expect(sect).not.toContain("<iframe");
});

test("missing iframe ignore", () => {
  const sect = section({
    title: "title",
    content: `<iframe src="missing" />`,
    remapping: new Map(),
    missingImage: "ignore",
  });
  expect(sect).toContain(`src="missing"`);
});

test("filtered tags", () => {
  const sect = section({
    title: "title",
    content: `<script><p>but I have secret text</p></script>`,
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toContain("<body />");
  expect(sect).not.toContain("script");
  expect(sect).not.toContain("I have secret text");
});

test.each([
  "datalist",
  "noembed",
  "noframes",
  "script",
  "style",
  "template",
  "title",
])("%s is dropped with its content", (tag) => {
  const sect = section({
    title: "title",
    content: `<div>before<${tag}><option>secret</option></${tag}>after</div>`,
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toContain("<div>beforeafter</div>");
});

test("head of a full document isn't chapter text", () => {
  const sect = section({
    title: "title",
    content: `<!doctype html><html><head><meta charset="utf-8"><title>secret</title><style>p > b { color: red }</style></head><body><p>text</p></body></html>`,
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toContain("<body><p>text</p></body>");
});

test("noscript keeps its text but not its styles", () => {
  const sect = section({
    title: "title",
    content: "<noscript><style>p { color: red }</style><p>text</p></noscript>",
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toContain("<noscript><p>text</p></noscript>");
});

test("ruby keeps its parentheses", () => {
  const sect = section({
    title: "title",
    content: "<ruby>base<rp>(</rp><rt>above</rt><rp>)</rp></ruby>",
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toContain("<body>base(above)</body>");
});

test("svg keeps its styles and title", () => {
  const sect = section({
    title: "title",
    content: `<svg><title>name</title><style>g > .dot { fill: red }</style><g><circle class="dot" /></g></svg>`,
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toContain(
    "<title>name</title><style>g > .dot { fill: red }</style><g>",
  );
});

test("svg drops its scripts", () => {
  const sect = section({
    title: "title",
    content: `<svg><script>secret()</script><circle r="1" /><foreignObject><script>secret()</script><p>text</p></foreignObject></svg>`,
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toContain("<circle");
  expect(sect).toContain("text</p>");
  expect(sect).not.toContain("script");
  expect(sect).not.toContain("secret");
});

test("svg and math drop their event handlers", () => {
  const sect = section({
    title: "title",
    content: `<svg onload="secret()" ONCLICK="secret()"><circle r="1" onClick="secret()" /><foreignObject><p class="kept" onclick="secret()">text</p></foreignObject></svg><math><mi onclick="secret()">x</mi></math>`,
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toMatch(/<circle\s+r="1" \/>/);
  expect(sect).toContain(`class="kept"`);
  expect(sect).toContain("<mi>x</mi>");
  expect(sect).not.toMatch(/onload|onclick|secret/i);
});

test("characters xml forbids can't hide scripts or handlers", () => {
  const sect = section({
    title: "title",
    content: `<svg \x01onload="secret()"><scr\x01ipt>secret()</scr\x01ipt><circle r="1" /></svg>`,
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toContain("<circle");
  expect(sect).not.toMatch(/onload|script|secret/);
});

test.each(["onclick", "ONCLICK", " onclick", "&#1;onclick", "o&#xfffe;nclick"])(
  "svg drops animations of the handler %j",
  (name) => {
    const sect = section({
      title: "title",
      content: `<svg><set attributeName="${name}" to="secret()" /><animate attributeName="${name}" values="secret()" /><circle r="1" /></svg>`,
      remapping: new Map(),
      missingImage: "error",
    });
    expect(sect).toContain("<circle");
    expect(sect).not.toMatch(/<set|<animate|secret/);
  },
);

test("frames in svg drop their srcdoc", () => {
  const props = {
    title: "title",
    content: `<svg><foreignObject><iframe src="frame" SRCDOC="<script>secret()</script>"></iframe></foreignObject><set attributeName="srcdoc" to="secret()" /></svg>`,
    remapping: new Map<string, string>(),
  };
  const remapping = new Map([["frame", "remapped"]]);
  const sect = section({ ...props, remapping, missingImage: "error" });
  expect(sect).toMatch(/<iframe\s+src="remapped"/);
  expect(sect).not.toMatch(/srcdoc|secret/i);
  expect(() => section({ ...props, missingImage: "error" })).toThrow();
});

test("svg keeps ordinary animations", () => {
  const sect = section({
    title: "title",
    content: `<svg><set attributeName="opacity" to="0" /><animate attributeName="r" values="1;2" /></svg>`,
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toMatch(/<set\s+attributeName="opacity"\s+to="0" \/>/);
  expect(sect).toMatch(/<animate\s+attributeName="r"\s+values="1;2" \/>/);
});

test.each([
  "javascript:secret()",
  "JavaScript:secret()",
  " javascript:secret()",
  "java\tscr\nipt:secret()",
  "java&#1;script&#xfffe;:secret()",
])("the link %j is dropped", (url) => {
  const sect = section({
    title: "title",
    content: `<a href="${url}">html</a><svg><a href="${url}" xlink:href="${url}">svg</a><foreignObject><form action="${url}"><button formaction="${url}">button</button></form><object data="${url}">object</object></foreignObject></svg>`,
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toContain("<a>html</a>");
  expect(sect).toContain(">svg</a>");
  expect(sect).toContain("<button>button</button>");
  expect(sect).toContain(">object</object>");
  expect(sect).not.toMatch(/secret|script/i);
});

test.each(["to", "from", "by", "values"])(
  "svg drops animations that set a javascript link with %s",
  (name) => {
    const sect = section({
      title: "title",
      content: `<svg><a><animate attributeName="href" ${name}="java\tscript:secret()" /><set attributeName="xlink:href" ${name}="JAVASCRIPT:secret()" />text</a></svg>`,
      remapping: new Map(),
      missingImage: "error",
    });
    expect(sect).toContain("<a>text</a>");
  },
);

test("svg drops animations with a javascript link among their values", () => {
  const sect = section({
    title: "title",
    content: `<svg><a><animate attributeName="href" values="#a; javascript:secret()" />text</a></svg>`,
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toContain("<a>text</a>");
});

test("ordinary links are kept", () => {
  const sect = section({
    title: "title",
    content: `<a href="https://example.com/javascript:">web</a><a href="javascript.html" title="javascript: a guide">relative</a><svg><a xlink:href="#id"><animate attributeName="href" values="#a;#b" /></a></svg>`,
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toContain(`href="https://example.com/javascript:"`);
  expect(sect).toContain(`href="javascript.html"`);
  expect(sect).toContain(`title="javascript: a guide"`);
  expect(sect).toContain(`xlink:href="#id"`);
  expect(sect).toContain(`values="#a;#b"`);
});

test("a javascript src follows the image policy", () => {
  const props = {
    title: "title",
    content: `<img src="javascript:image" alt="text" />`,
    remapping: new Map<string, string>(),
  };
  const remapping = new Map([["javascript:image", "remapped"]]);
  expect(section({ ...props, remapping, missingImage: "error" })).toContain(
    `src="remapped"`,
  );
  expect(() => section({ ...props, missingImage: "error" })).toThrow();
  expect(section({ ...props, missingImage: "remove" })).not.toContain("<img");
  const ignored = section({ ...props, missingImage: "ignore" });
  expect(ignored).toMatch(/<img\s+alt="text" \/>/);
});

test("math keeps its annotation as an element", () => {
  const sect = section({
    title: "title",
    content: `<math><semantics><mi>x</mi><annotation>source</annotation></semantics></math>`,
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toContain(
    "<semantics><mi>x</mi><annotation>source</annotation></semantics>",
  );
});

test("invalid tag unwraps", () => {
  const sect = section({
    title: "title",
    content: "<bar>x</bar>",
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).not.toContain("<bar>");
  expect(sect).toContain("x");
});

test("comments", () => {
  const sect = section({
    title: "title",
    content: "<div><!-- I am a comment --><span>but I'm not</span></div>",
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).not.toContain("comment");
  expect(sect).toContain("I'm not");
});

test("pre", () => {
  const sect = section({
    title: "title",
    content: "<pre>a<span>b</span>c</pre>",
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toContain("a<span>b</span>c");
});

test("svg", () => {
  const svg = section({
    title: "title",
    content: `<svg
  stroke="currentColor"
  fill="none"
  stroke-width="0"
  viewBox="0 0 15 15"
  height="1em"
  width="1em"
  xmlns="http://www.w3.org/2000/svg"
>
  <path
    fill-rule="evenodd"
    clip-rule="evenodd"
    d="M3 2C2.44772 2 2 2.44772 2 3V12C2 12.5523 2.44772 13 3 13H12C12.5523 13 13 12.5523 13 12V8.5C13 8.22386      12.7761 8 12.5 8C12.2239 8 12 8.22386 12 8.5V12H3V3L6.5 3C6.77614 3 7 2.77614 7 2.5C7 2.22386 6.77614 2 6.5 2H3ZM12.8     536 2.14645C12.9015 2.19439 12.9377 2.24964 12.9621 2.30861C12.9861 2.36669 12.9996 2.4303 13 2.497L13 2.5V2.50049V5.5     C13 5.77614 12.7761 6 12.5 6C12.2239 6 12 5.77614 12 5.5V3.70711L6.85355 8.85355C6.65829 9.04882 6.34171 9.04882 6.146     45 8.85355C5.95118 8.65829 5.95118 8.34171 6.14645 8.14645L11.2929 3H9.5C9.22386 3 9 2.77614 9 2.5C9 2.22386 9.22386 2      9.5 2H12.4999H12.5C12.5678 2 12.6324 2.01349 12.6914 2.03794C12.7504 2.06234 12.8056 2.09851 12.8536 2.14645Z"
    fill="currentColor"
  />
</svg>`,
    remapping: new Map(),
    missingImage: "error",
  });
  expect(svg).toContain(`height="1em"`);
  expect(svg).toContain("<path");
  expect(svg).toContain(`d="`);
});

test("math", () => {
  const sect = section({
    title: "title",
    content: `<math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><msup><mi>x</mi><mn>2</mn></msup></mrow></math>`,
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toContain(`xmlns="http://www.w3.org/1998/Math/MathML"`);
  expect(sect).toContain(`display="block"`);
  expect(sect).toContain("<mrow>");
  expect(sect).toContain("<msup>");
  expect(sect).toContain("<mi>x</mi>");
  expect(sect).toContain("<mn>2</mn>");
});

test("math attributes", () => {
  const sect = section({
    title: "title",
    content: `<math><mo stretchy="true" fence="true">(</mo><mi mathvariant="bold">A</mi></math>`,
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toContain(`stretchy="true"`);
  expect(sect).toContain(`fence="true"`);
  expect(sect).toContain(`mathvariant="bold"`);
});

test("math nested in content", () => {
  const sect = section({
    title: "title",
    content: `<p>The formula is <math><mi>x</mi></math> here</p>`,
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toContain("<p>");
  expect(sect).toMatch(
    /<math\s+xmlns="http:\/\/www.w3.org\/1998\/Math\/MathML">/,
  );
  expect(sect).toContain("<mi>x</mi>");
  expect(sect).toContain("The formula is");
  expect(sect).toContain("here");
});

test("svg from html is valid in xhtml", () => {
  const sect = section({
    title: "title",
    content: `<svg><linearGradient id="g" /><use xlink:href="#g" /><foreignObject><p>text</p></foreignObject></svg>`,
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toMatch(/<svg\s+xmlns="http:\/\/www.w3.org\/2000\/svg">/);
  expect(sect).toContain("<linearGradient");
  expect(sect).toContain("<foreignObject>");
  expect(sect).toContain(`xlink:href="#g"`);
  expect(sect).toContain(`xmlns:xlink="http://www.w3.org/1999/xlink"`);
  expect(sect).toMatch(/<p\s+xmlns="http:\/\/www.w3.org\/1999\/xhtml">text/);
});

test("noscript holds elements", () => {
  const sect = section({
    title: "title",
    content: "<noscript><p>text</p></noscript>",
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toContain("<noscript><p>text</p></noscript>");
});

test("characters xml forbids are dropped", () => {
  const sect = section({
    title: "ti\x01tle",
    content: `<p title="a\x02b">page\fbreak \u{1f389}</p>`,
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toContain("<title>title</title>");
  expect(sect).toContain(`title="ab"`);
  expect(sect).toContain("pagebreak \u{1f389}");
});

test("text can't hold a literal cdata end", () => {
  const sect = section({
    title: "title",
    content: "<pre>x[y[0]]&gt;1 ]]\x01&gt;</pre>",
    remapping: new Map(),
    missingImage: "error",
  });
  expect(sect).toContain("<pre>x[y[0]]&gt;1 ]]&gt;</pre>");
});

test("an encoded src matches an encoded key", () => {
  const sect = section({
    title: "title",
    content: `<img src="a%20b.png" />`,
    remapping: new Map([["a%20b.png", "remapped"]]),
    missingImage: "error",
  });
  expect(sect).toContain(`src="remapped"`);
});

test("full document", () => {
  const sect = section({
    title: "title",
    content: `<!doctype html><html><body><p>some text</p><img src="img.png"></body></html>`,
    remapping: new Map([["img.png", "img.png"]]),
    missingImage: "error",
  });
  expect(sect).toContain("some text");
  expect(sect).toMatch(/<img\s+src="img.png"\s+\/>/);
});
