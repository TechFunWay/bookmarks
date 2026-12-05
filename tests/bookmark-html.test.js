const test = require("node:test");
const assert = require("node:assert/strict");
const { generate } = require("../static/js/bookmark-html.js");

test("Netscape HTML exporter escapes text and attributes and preserves remarks", () => {
  const html = generate([
    {
      type: "folder",
      title: 'Tools & <Docs>',
      children: [
        {
          type: "bookmark",
          title: 'A <B> & "C"',
          url: 'https://example.com/?a=1&b="2"',
          favicon_url: 'data:image/png;base64,AA=="',
          remark: "line one\nline two & <private>",
        },
      ],
    },
  ]);

  assert.match(html, /<!DOCTYPE NETSCAPE-Bookmark-file-1>/);
  assert.match(html, /Tools &amp; &lt;Docs&gt;/);
  assert.match(html, /HREF="https:\/\/example\.com\/\?a=1&amp;b=&quot;2&quot;"/);
  assert.match(html, /ICON="data:image\/png;base64,AA==&quot;"/);
  assert.match(html, /A &lt;B&gt; &amp; "C"/);
  assert.match(html, /<DD>line one\nline two &amp; &lt;private&gt;<\/DD>/);
  assert.doesNotMatch(html, /<B>/);
});
