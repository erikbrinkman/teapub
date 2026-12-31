import { expect, setSystemTime, test } from "bun:test";
import JsZip from "jszip";
import { loremIpsum } from "lorem-ipsum";
import sharp from "sharp";
import { type ImageData, render } from "./index.js";

async function randomImage(): Promise<Uint8Array> {
  const buffer = await sharp({
    create: {
      width: 500,
      height: 300,
      channels: 4,
      background: {
        r: Math.floor(Math.random() * 256),
        g: Math.floor(Math.random() * 256),
        b: Math.floor(Math.random() * 256),
        alpha: 1,
      },
    },
  })
    .png()
    .toBuffer();
  return new Uint8Array(buffer);
}

test("minimal", async () => {
  // create
  const text = loremIpsum({ count: 10, units: "paragraphs" });
  const formatted = text
    .split("\n")
    .map((par) => `<p>${par}</p>`)
    .join("");
  const buff = await render({
    title: "Simple Book Title",
    sections: [
      { title: "section", content: `<h1>Section Title</h1>${formatted}` },
    ],
  });
  expect(buff.length).toBeGreaterThan(0);

  // validate buffer
  const zip = await JsZip.loadAsync(buff);
  const mimetype = await zip.file("mimetype")?.async("string");
  expect(mimetype).toBe("application/epub+zip");

  // write for external verification
  await Bun.write("minimal.epub", buff);
});

test("emits an epub 3 nav document and reproducible dcterms:modified", async () => {
  const modified = new Date("2026-01-02T03:04:05.678Z");
  const options = {
    title: "Book",
    modified,
    sections: [{ title: "One", content: "<p>hi</p>" }],
  };
  const buff = await render(options);

  const zip = await JsZip.loadAsync(buff);
  const opf = await zip.file("OEBPS/content.opf")?.async("string");
  expect(opf).toContain(`properties="nav"`);
  expect(opf).toContain(`href="nav.xhtml"`);
  expect(zip.file("OEBPS/nav.xhtml")).not.toBeNull();
  expect(opf).toContain(
    `property="dcterms:modified">2026-01-02T03:04:05Z</meta>`,
  );
  expect(opf).toContain(`toc="toc"`);

  // pin uid so uuid randomness doesn't mask a reproducibility regression
  const optionsWithUid = { ...options, uid: "fixed-uid" };
  const first = await render(optionsWithUid);
  setSystemTime(new Date("2030-01-01T00:00:00Z"));
  const second = await render(optionsWithUid);
  setSystemTime();
  expect(first).toEqual(second);
});

test("font names are encoded in the manifest", async () => {
  const buff = await render({
    title: "Fonts",
    sections: [{ title: "s", content: "<p>text</p>" }],
    fonts: new Map([["My Font.woff2", new Uint8Array([1])]]),
  });
  const zip = await JsZip.loadAsync(buff);
  const opf = await zip.file("OEBPS/content.opf")?.async("string");
  expect(opf).toContain(`href="fonts/My%20Font.woff2"`);
  expect(zip.file("OEBPS/fonts/My Font.woff2")).not.toBeNull();
});

test("frame manifest entry is a valid xhtml item", async () => {
  const frame = `<!doctype html><html><head></head><body><p>f</p></body></html>`;
  const buff = await render({
    title: "Framed",
    sections: [{ title: "s", content: `<iframe src="cid:frame"></iframe>` }],
    frames: new Map([["cid:frame", frame]]),
  });

  const zip = await JsZip.loadAsync(buff);
  const opf = await zip.file("OEBPS/content.opf")?.async("string");
  expect(opf).toContain(`href="frames/frame_0.xhtml"`);
  expect(opf).toContain(`id="frame_0"`);
  expect(opf).toContain(`media-type="application/xhtml+xml"`);
  expect(opf).not.toContain("frame_0.xhtml.html");
  expect(opf).not.toContain(`media-type="text/html"`);
  // the frame file is written at the manifested href
  expect(zip.file("OEBPS/frames/frame_0.xhtml")).not.toBeNull();
});

test("advanced", async () => {
  // generate content
  const sections = [];
  const images = new Map<string, ImageData>();
  const frame = `
<!doctype html>
<html><head></head><body><p>inside frame</p></body></html>
  `;
  const frames = new Map<string, string>([["cid:frame", frame]]);
  for (let i = 0; i < 4; ++i) {
    // text content
    const title = loremIpsum({ count: 2, units: "words" });
    const text = loremIpsum({ count: 10, units: "paragraphs" });
    const array = text.split("\n").map((par) => {
      const [first, ...rest] = par.split(" ");
      return `<p><a href="#">${first}</a> ${rest.join(" ")}</p>`;
    });
    array.push(`<iframe src="cid:frame"></iframe>`);

    // image
    const imageName = `[[replace_${i}]].png`;
    const data = await randomImage();
    array.push(`<img src="${imageName}"></img>`);
    images.set(imageName, {
      data,
      mime: i % 2 === 0 ? "image/png" : undefined,
    });

    // write
    const content = array.join("");
    const titleTitle = title
      .split(" ")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
    sections.push({ title, content: `<h1>${titleTitle}</h1>${content}` });
  }

  // write
  const buff = await render({
    title: "Advanced Book Title",
    author: "Lorem Ipsum",
    publisher: "Advanced Publishing House",
    description: "A book about Latin",
    subjects: ["lorem", "ipsum"],
    copyright: "© today",
    sections,
    images,
    frames,
    css: "a { text-decoration: none; }",
  });
  expect(buff.length).toBeGreaterThan(0);

  // validate
  const zip = await JsZip.loadAsync(buff);
  const mimetype = await zip.file("mimetype")?.async("string");
  expect(mimetype).toBe("application/epub+zip");

  // write for external validation
  await Bun.write("advanced.epub", buff);
});
