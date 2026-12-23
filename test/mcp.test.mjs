import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import assert from "node:assert/strict";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const bridge = join(root, "flow-openapi-bridge.mjs");

function start(env = {}) {
  const { FLOW_API_KEY: ignored, ...base } = process.env;
  void ignored;
  const child = spawn(process.execPath, [bridge], {
    env: { ...base, FLOW_API_KEY: "", ...env },
    stdio: ["pipe", "pipe", "pipe"],
  });
  let buffer = "";
  const pending = new Map();
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk) => {
    buffer += chunk;
    let nl;
    while ((nl = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line) continue;
      const msg = JSON.parse(line);
      const settle = pending.get(msg.id);
      if (settle !== undefined) {
        pending.delete(msg.id);
        settle(msg);
      }
    }
  });
  let nextId = 1;
  const request = (method, params) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      const timer = setTimeout(() => reject(new Error(`timeout waiting for ${method}`)), 5000);
      pending.set(id, (msg) => {
        clearTimeout(timer);
        resolve(msg);
      });
      child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
    });
  const close = () => {
    child.stdin.end();
    child.kill();
  };
  return { request, close };
}

test("initialize and tools/list expose the 44 Flow tools", async () => {
  const session = start();
  try {
    const init = await session.request("initialize", {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "test", version: "1.0.0" },
    });
    assert.equal(init.result.serverInfo.name, "flow-openapi");
    assert.equal(init.result.serverInfo.version, "1.0.0");
    assert.deepEqual(init.result.capabilities, { tools: {} });
    const list = await session.request("tools/list", {});
    assert.equal(list.result.tools.length, 44);
    const byName = new Map(list.result.tools.map((tool) => [tool.name, tool]));
    assert.ok(byName.has("flow_api_request"));
    assert.ok(byName.has("flow_get_my_profile"));
    assert.equal(byName.get("flow_query_tasks").annotations.readOnlyHint, true);
    assert.equal(byName.get("flow_delete_event").annotations.destructiveHint, true);
    assert.equal(byName.get("flow_save_attachment").inputSchema.properties.savePath.description.includes("home"), false);
  } finally {
    session.close();
  }
});

test("an empty FLOW_API_KEY fails before any network call", async () => {
  const session = start();
  try {
    const res = await session.request("tools/call", { name: "flow_get_my_profile", arguments: {} });
    assert.equal(res.result.isError, true);
    assert.match(res.result.content[0].text, /FLOW_API_KEY is empty/);
  } finally {
    session.close();
  }
});

test("unknown methods and notifications are handled", async () => {
  const session = start();
  try {
    const res = await session.request("no/such", {});
    assert.equal(res.error.code, -32601);
  } finally {
    session.close();
  }
});
