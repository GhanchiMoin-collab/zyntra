// Proves that text from other people cannot become code on the page.
// Run: node --test tests/client-xss.test.mjs
import test from "node:test"; import assert from "node:assert"; import fs from "node:fs";
const src = fs.readFileSync(new URL("../script.js", import.meta.url), "utf8");
const grab = (name) => { const m = src.match(new RegExp(`^function ${name}\\b[\\s\\S]*?^}`, "m")); return m ? m[0] : ""; };
const lib = new Function(`${grab("safeUrl")}\n${grab("linkifyText")}\n${grab("escapeForDisplay")}\n${grab("escapeAttr")}\n${grab("buildImageBlockHTML")}\n${grab("extractImageBlocks")}\nconst isCroppedImageUrl = () => false;\nreturn { linkifyText, buildImageBlockHTML, extractImageBlocks };`)();
// true if any tag carries an event handler outside a quoted value
const injected = (html) => (html.match(/<[a-z][^>]*>/gi) || []).some((t) => /[\s"'\/]on\w+\s*=/i.test(t.replace(/="[^"]*"/g, '=""')));

test("a markdown link cannot add attributes", () => {
  assert.ok(!injected(lib.linkifyText('[x](https://a.com/"onmouseover="alert`1`)')));
});
test("a bare link cannot add attributes", () => {
  assert.ok(!injected(lib.linkifyText('see https://a.com/"onmouseover="alert`1`//x')));
});
test("an image address cannot add attributes", () => {
  const { images } = lib.extractImageBlocks('![a](https://x.invalid/"onerror="alert`1`)');
  assert.ok(!injected(lib.buildImageBlockHTML(images[0])));
});
test("normal links still work", () => {
  assert.match(lib.linkifyText("[Docs](https://a.com/p?q=1)"), /href="https:\/\/a\.com\/p\?q=1"/);
});
test("notifications and source cards are escaped", () => {
  assert.doesNotMatch(src, /\$\{n\.(title|message)\b/);
  assert.doesNotMatch(src, /\$\{src\.(title|snippet|url)\s*(\}|\|\|)/);
});
