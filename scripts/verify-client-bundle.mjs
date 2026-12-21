import fs from "node:fs";
import path from "node:path";

const envFile = path.resolve(".env");
const distDir = path.resolve("dist");
if (!fs.existsSync(envFile) || !fs.existsSync(distDir)) {
  console.error("Build the app and provide a local .env before scanning the client bundle.");
  process.exit(1);
}

const env = Object.fromEntries(fs.readFileSync(envFile, "utf8").split(/\r?\n/).flatMap((line) => {
  const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
  if (!match) return [];
  return [[match[1], match[2].trim().replace(/^(?:"([\s\S]*)"|'([\s\S]*)')$/, (_, doubleQuoted, singleQuoted) => doubleQuoted ?? singleQuoted)]];
}));

function listFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    return entry.isDirectory() ? listFiles(fullPath) : [fullPath];
  });
}

const bundle = listFiles(distDir).filter((file) => /\.(?:js|html|css)$/.test(file)).map((file) => fs.readFileSync(file, "utf8")).join("\n");
const secretNames = Object.keys(env).filter((name) => /(?:SERVICE_ROLE|SECRET|DATABASE_PASSWORD|SESSION_POOLER|NEW_PASSWORD|OPENROUTER_API_KEY)/i.test(name));
const leaked = secretNames.filter((name) => env[name] && bundle.includes(env[name]));
console.log(JSON.stringify({ scannedFiles: listFiles(distDir).length, serverSecretsInBundle: leaked.length === 0, leakedVariableNames: leaked }, null, 2));
if (leaked.length) process.exit(1);
