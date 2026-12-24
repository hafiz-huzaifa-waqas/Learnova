import { marked } from "marked";
import DOMPurify from "dompurify";
import hljs from "highlight.js/lib/core";
import javascript from "highlight.js/lib/languages/javascript";
import typescript from "highlight.js/lib/languages/typescript";
import python from "highlight.js/lib/languages/python";
import cpp from "highlight.js/lib/languages/cpp";
import java from "highlight.js/lib/languages/java";
import sql from "highlight.js/lib/languages/sql";
import json from "highlight.js/lib/languages/json";
import bash from "highlight.js/lib/languages/bash";

for (const [name, grammar] of Object.entries({ javascript, js: javascript, typescript, ts: typescript, python, py: python, cpp, c: cpp, java, sql, json, bash, sh: bash })) {
  hljs.registerLanguage(name, grammar);
}

const renderer = new marked.Renderer();
renderer.code = ({ text, lang }) => {
  const language = String(lang || "").trim().toLowerCase().replace(/[^a-z0-9_+-]/g, "");
  const result = language && hljs.getLanguage(language)
    ? hljs.highlight(text, { language, ignoreIllegals: true })
    : hljs.highlightAuto(text);
  return `<pre><code class="hljs${language ? ` language-${language}` : ""}">${result.value}</code></pre>`;
};

marked.setOptions({ gfm: true, breaks: true, renderer });

function renderMarkdown(value) {
  const rendered = marked.parse(String(value || ""), { async: false });
  return DOMPurify.sanitize(rendered, { USE_PROFILES: { html: true } });
}

window.StudyMateChatMarkdown = { render: renderMarkdown };
