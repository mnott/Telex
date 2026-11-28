import test from "node:test";
import assert from "node:assert/strict";
import { TelegramClient } from "teleproto";
import { StringSession } from "teleproto/sessions/index.js";

// gramjs (telegram@2.26) StringSession format, rebuilt from known fake values:
// "1" + base64(dcId[1] | addrLen[2 BE] | addr | port[2 BE] | authKey[256])
function gramjsEncode(dc: number, addr: string, port: number, key: Buffer): string {
  const len = Buffer.alloc(2);
  len.writeUInt16BE(Buffer.byteLength(addr), 0);
  const p = Buffer.alloc(2);
  p.writeUInt16BE(port, 0);
  return "1" + Buffer.concat([Buffer.from([dc]), len, Buffer.from(addr), p, key]).toString("base64");
}

const fakeKey = Buffer.alloc(256);
for (let i = 0; i < 256; i++) fakeKey[i] = (i * 7 + 3) & 0xff;

test("gramjs-format session string loads in teleproto", async () => {
  const s = new StringSession(gramjsEncode(4, "149.154.167.91", 443, fakeKey));
  await s.load();
  assert.equal(s.dcId, 4);
  assert.equal(s.serverAddress, "149.154.167.91");
  assert.equal(s.port, 443);
  assert.deepEqual(s.authKey?.getKey(), fakeKey);
});

test("teleproto save() round-trips byte-identical to gramjs format", async () => {
  const str = gramjsEncode(2, "149.154.167.51", 443, fakeKey);
  const s = new StringSession(str);
  await s.load();
  assert.equal(s.save(), str);
});

test("setLogLevel('none') and qrCode callback signature exist (types + runtime)", () => {
  const client = new TelegramClient(new StringSession(""), 1, "fake", { connectionRetries: 0 });
  client.setLogLevel("none" as any);
  const qr: (q: { token: Buffer; expires: number }) => Promise<void> = async () => {};
  type Params = Parameters<TelegramClient["signInUserWithQrCode"]>[1];
  const params: Pick<Params, "qrCode"> = { qrCode: qr };
  assert.equal(typeof params.qrCode, "function");
  assert.equal(typeof client.signInUserWithQrCode, "function");
});

test("fake-client adapter: watcher-facing surface exists on teleproto client", async () => {
  const { NewMessage } = await import("teleproto/events/index.js");
  const { Api } = await import("teleproto/tl/index.js");
  const { CustomFile } = await import("teleproto/client/uploads.js");
  const client = new TelegramClient(new StringSession(""), 1, "fake", { connectionRetries: 0 });
  for (const m of ["addEventHandler", "sendMessage", "sendFile", "downloadMedia", "invoke", "connect", "disconnect", "getMe"] as const) {
    assert.equal(typeof (client as any)[m], "function", m);
  }
  assert.equal(typeof NewMessage, "function");
  assert.equal(typeof Api.messages.SetTyping, "function");
  const f = new CustomFile("a.txt", 3, "/nonexistent");
  assert.equal(f.name, "a.txt");
  const calls: string[] = [];
  const fake = { sendMessage: async (_p: unknown, o: { message: string }) => { calls.push(o.message); } };
  await fake.sendMessage("me", { message: "hi" });
  assert.deepEqual(calls, ["hi"]);
});
