import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { request } from "node:http";
import { startLauncherServer } from "../../macos/server.mjs";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { resolve } from "node:path";

async function fixture(t) {
  const temporary = await mkdtemp(join(tmpdir(), "typing-fishing-server-test-"));
  const root = join(temporary, "web");
  await mkdir(root);
  await writeFile(join(root, "index.html"), "<!doctype html><title>Typing Fishing</title>");
  await writeFile(join(root, "test.js"), "console.log('test');");
  await writeFile(join(root, "GAME_RIGHTS.txt"), "No license granted. All rights reserved.");
  await writeFile(join(root, "plate.jpg"), Buffer.from([255, 216, 255, 217]));
  await writeFile(join(root, "plate.png"), Buffer.from([137, 80, 78, 71]));
  await writeFile(join(temporary, "outside.txt"), "outside-fixture");
  await writeFile(join(root, ".hidden"), "hidden-fixture");
  await symlink(join(temporary, "outside.txt"), join(root, "escape.txt"));
  const server = await startLauncherServer({ root, port: 0 });
  const port = server.address().port;
  t.after(async () => {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    await rm(temporary, { recursive: true, force: true });
  });
  const get = (path = "/", options = {}) => new Promise((resolve, reject) => {
    const req = request({ hostname: "127.0.0.1", port, path, ...options }, response => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", data => { body += data; });
      response.on("end", () => resolve({ status: response.statusCode, headers: response.headers, body }));
    });
    req.on("error", reject); req.end();
  });
  return { server, port, get };
}

test("serves bundled files on loopback with explicit safe types", async t => {
  const { server, get } = await fixture(t);
  assert.equal(server.address().address, "127.0.0.1");
  const home = await get();
  assert.equal(home.status, 200);
  assert.match(home.body, /Typing Fishing/);
  assert.equal(home.headers["x-content-type-options"], "nosniff");
  assert.equal(home.headers["cache-control"], "no-store");
  assert.match((await get("/test.js")).headers["content-type"], /^text\/javascript/);
  assert.equal((await get("/plate.jpg")).headers["content-type"], "image/jpeg");
  assert.equal((await get("/plate.png")).headers["content-type"], "image/png");
  const rights=await get('/GAME_RIGHTS.txt');assert.equal(rights.headers['content-type'],'text/plain; charset=utf-8');assert.match(rights.body,/All rights reserved/);
});
test("HEAD has no body and unsupported writes are rejected", async t => {
  const { get } = await fixture(t);
  assert.equal((await get("/", { method: "HEAD" })).body, "");
  for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
    assert.equal((await get("/", { method })).status, 405);
  }
});
test("rejects traversal, hidden files, symlink escape, and malformed paths", async t => {
  const { get } = await fixture(t);
  for (const path of ["/../outside.txt", "/%2e%2e/outside.txt", "/%2e%2e%2foutside.txt", "/a/../../outside.txt", "/.hidden", "/escape.txt", "/%zz", "/%00", "/a%5c..%5coutside.txt"]) {
    const result = await get(path);
    assert.ok(result.status >= 400, path);
    assert.ok(!result.body.includes("outside-fixture"), path);
    assert.ok(!result.body.includes("hidden-fixture"), path);
  }
});
test("rejects foreign Host headers and oversized paths", async t => {
  const { get } = await fixture(t);
  assert.equal((await get("/", { headers: { Host: "untrusted.example" } })).status, 403);
  assert.equal((await get("/" + "a".repeat(2048))).status, 414);
});
test("does not take over an occupied port", async t => {
  const { port } = await fixture(t);
  await assert.rejects(startLauncherServer({ root: "dist", port }), { code: "EADDRINUSE" });
});

test("diagnostic CLI binds only an ephemeral loopback port and exits on stdin EOF",async t=>{
  const directory=await mkdtemp(join(tmpdir(),'typing-fishing-cli-test-'));
  await writeFile(join(directory,'index.html'),'diagnostic fixture');
  const child=spawn(process.execPath,[resolve('macos/server.mjs'),directory,'--smoke-test'],{stdio:['pipe','pipe','pipe']});
  t.after(async()=>{if(child.exitCode===null)child.kill('SIGTERM');await rm(directory,{recursive:true,force:true});});
  const exited=once(child,'exit');let output='';
  const ready=new Promise((resolveReady,reject)=>{child.once('error',reject);child.stdout.on('data',chunk=>{output+=chunk;if(output.includes('\n'))resolveReady(JSON.parse(output.split('\n')[0]));});});
  const message=await ready;assert.equal(message.status,'ready');assert.ok(message.port>0);assert.notEqual(message.port,5173);
  const response=await fetch(`http://127.0.0.1:${message.port}/`);assert.equal(await response.text(),'diagnostic fixture');
  child.stdin.end();assert.equal((await exited)[0],0);await assert.rejects(fetch(`http://127.0.0.1:${message.port}/`,{signal:AbortSignal.timeout(1000)}));
});
