import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parseConfig } from "../src/config/schema.ts";
import { sensitivePatterns } from "../src/lib/sensitive.ts";
import { responseSchema } from "../src/lib/status.ts";

const skip = new Set([
  ".git",
  ".data",
  ".wrangler",
  ".vercel",
  "node_modules",
  "dist",
  "output",
  "docs-private",
  ".playwright-cli",
]);
const skipName = (name) =>
  skip.has(name) ||
  name === ".DS_Store" ||
  (name.startsWith(".env") && name !== ".env.example") ||
  name.startsWith(".dev.vars");

function publicTree(dir = ".") {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (skipName(entry.name)) return [];
    const path = join(dir, entry.name);
    return entry.isDirectory()
      ? publicTree(path)
      : entry.isFile()
        ? [path]
        : [];
  });
}

function git(...args) {
  return execFileSync("git", args, {
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });
}

const findings = [];
function scan(source, data, isPatch = false) {
  if (data.includes("\0")) return;
  data.split(/\r?\n/).forEach((line, index) => {
    if (isPatch) {
      if (!/^[+-](?![+-]{2})/.test(line)) return;
      line = line.slice(1);
    }
    for (const [label, pattern] of sensitivePatterns) {
      if (pattern.test(line))
        findings.push(`${source}:${index + 1} contains ${label}`);
    }
  });
}

try {
  const selected = process.env.OFFICE_CONFIG;
  const configs = new Set(
    ["office.config.json", "examples/caldwell-hq.json", selected].filter(
      Boolean,
    ),
  );
  for (const file of configs) {
    const source = readFileSync(file, "utf8");
    const config = parseConfig(JSON.parse(source), file);
    scan(file, source);
    console.log(
      `${file}: ${config.departments.length} rooms, ${config.agents.length} desks`,
    );
  }
  responseSchema.parse(JSON.parse(readFileSync("public/status.json", "utf8")));
  const hasGit = existsSync(".git");
  const files = hasGit
    ? git("ls-files", "-z", "--cached", "--others", "--exclude-standard")
        .split("\0")
        .filter(Boolean)
    : publicTree();
  for (const file of new Set(files)) {
    if (file.split("/").some(skipName)) {
      findings.push(`${file} is tracked despite being reserved for local data`);
      continue;
    }
    if (configs.has(file) || !existsSync(file)) continue;
    const stat = lstatSync(file);
    if (stat.isSymbolicLink()) {
      findings.push(`${file} is a tracked or unignored symlink`);
      continue;
    }
    if (stat.isFile()) scan(file, readFileSync(file).toString("utf8"));
  }
  if (process.argv.includes("--history") && hasGit) {
    const historyPaths = git("log", "--all", "--format=", "--name-only", "-z");
    for (const file of new Set(
      historyPaths
        .split("\0")
        .map((path) => path.trim())
        .filter(Boolean),
    )) {
      if (file.split("/").some(skipName))
        findings.push(`Git history contains reserved path ${file}`);
    }
    scan(
      "Git patches",
      git("log", "--all", "-p", "--format=", "--no-color", "--no-ext-diff"),
      true,
    );
    scan(
      "Git author and commit messages",
      git("log", "--all", "--format=%ae%n%ce%n%B"),
    );
  }
  if (findings.length) throw new Error(findings.join("\n"));
  console.log(
    `Privacy scan passed${process.argv.includes("--history") ? " (including Git history)" : ""}.`,
  );
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
