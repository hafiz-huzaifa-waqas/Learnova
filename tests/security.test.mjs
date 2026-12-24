import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { test } from "node:test";

const componentsContext = { window: {} };
runInNewContext(
  readFileSync(new URL("../src/components/components.js", import.meta.url), "utf8"),
  componentsContext,
);

const { button, escapeHTML, progressBar } = componentsContext.window.StudyMateComponents;

test("escapes HTML metacharacters in user-provided text", () => {
  assert.equal(
    escapeHTML(`<img src=x onerror="alert(1)"> & 'quoted'`),
    "&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; &#39;quoted&#39;",
  );
});

test("renders button labels as text rather than executable markup", () => {
  const markup = button('<img src=x onerror="alert(1)">', {
    className: '"><img src=x>',
    attributes: { title: '"><img src=x>', onclick: "alert(1)" },
  });
  assert.match(markup, /&lt;img/);
  assert.doesNotMatch(markup, /<img/);
  assert.doesNotMatch(markup, /onclick=/);
  assert.match(markup, /title="&quot;&gt;&lt;img/);
});

test("does not accept injected progress-bar class names", () => {
  const markup = progressBar(50, 'purple"><img src=x>');
  assert.match(markup, /progress-fill progress-purple/);
  assert.doesNotMatch(markup, /<img/);
});
