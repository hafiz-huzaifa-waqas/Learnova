import { readFileSync } from "node:fs";
import { spawn } from "node:child_process";

const env = {};
for (const line of readFileSync(new URL("../.env", import.meta.url), "utf8").split(/\r?\n/)) {
  const match = line.match(/^([A-Za-z0-9_]+)=(.*)$/);
  if (!match) continue;
  let value = match[2].trim();
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    value = value.slice(1, -1);
  }
  env[match[1]] = value;
}

const key = env.OPENROUTER_API_KEY || "";
const model = env.OPENROUTER_MODEL || "openrouter/free";
console.log(JSON.stringify({
  model,
  keyPresent: key.length > 0,
  keyLength: key.length,
  keyHasWhitespace: /\s/.test(key),
  keyLooksLikeSk: key.startsWith("sk-"),
}));
if (!key) process.exit(2);

const body = JSON.stringify({
  model,
  messages: [
    { role: "system", content: "Return JSON only: {\"scope\":\"academic\",\"reply_language\":\"English\"}" },
    { role: "user", content: "Explain what a function is in Python in one sentence." },
  ],
  max_tokens: 300,
  temperature: 0.35,
  reasoning: { effort: "none" },
});

const child = spawn("curl.exe", [
  "--silent",
  "--show-error",
  "--max-time",
  "50",
  "--connect-timeout",
  "30",
  "-D",
  "-",
  "-o",
  "-",
  "-X",
  "POST",
  "https://openrouter.ai/api/v1/chat/completions",
  "-H",
  "Content-Type: application/json",
  "-H",
  "X-OpenRouter-Title: Learnova diagnostic",
  "-H",
  `Authorization: Bearer ${key}`,
  "--data-binary",
  "@-",
], { stdio: ["pipe", "pipe", "pipe"] });

let stdout = "";
let stderr = "";
child.stdout.setEncoding("utf8");
child.stderr.setEncoding("utf8");
child.stdout.on("data", (chunk) => { stdout += chunk; });
child.stderr.on("data", (chunk) => { stderr += chunk; });
child.stdin.end(body);

const exitCode = await new Promise((resolve) => child.on("close", resolve));
const splitAt = stdout.indexOf("\r\n\r\n");
const headerText = splitAt >= 0 ? stdout.slice(0, splitAt) : "";
const raw = splitAt >= 0 ? stdout.slice(splitAt + 4) : stdout;
const statusLine = headerText.split(/\r?\n/)[0] || "";
let payload = null;
let parseError = null;
try { payload = JSON.parse(raw); } catch (error) { parseError = error.message; }

function summarize(value) {
  if (value == null) return { type: value === null ? "null" : "undefined" };
  if (typeof value === "string") return { type: "string", length: value.length, preview: value.slice(0, 300) };
  if (Array.isArray(value)) {
    return {
      type: "array",
      length: value.length,
      items: value.slice(0, 4).map((item) => (
        item && typeof item === "object"
          ? { keys: Object.keys(item), type: item.type || null, textLength: typeof item.text === "string" ? item.text.length : null }
          : { type: typeof item }
      )),
    };
  }
  if (typeof value === "object") return { type: "object", keys: Object.keys(value) };
  return { type: typeof value };
}

const choice = payload?.choices?.[0] || null;
const message = choice?.message || null;
console.log(JSON.stringify({
  exitCode,
  curlError: stderr.slice(0, 300),
  statusLine,
  bodyLength: raw.length,
  parseError,
  topKeys: payload && typeof payload === "object" ? Object.keys(payload) : [],
  error: payload?.error ? { message: String(payload.error.message || payload.error).slice(0, 400), code: payload.error.code ?? null } : null,
  modelUsed: payload?.model || null,
  choiceCount: Array.isArray(payload?.choices) ? payload.choices.length : null,
  finishReason: choice?.finish_reason || null,
  nativeFinishReason: choice?.native_finish_reason || null,
  messageKeys: message && typeof message === "object" ? Object.keys(message) : [],
  content: summarize(message?.content),
  reasoning: summarize(message?.reasoning),
  usage: payload?.usage || null,
}, null, 2));
