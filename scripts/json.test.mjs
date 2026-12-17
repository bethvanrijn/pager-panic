import assert from "node:assert/strict";
import { Readable } from "node:stream";
import test from "node:test";
import { readJson } from "../server/json.js";

function parse(bytes, headers = {}, limit = 64) {
  const req = Readable.from([bytes.subarray(0, 2), bytes.subarray(2)]);
  req.headers = { "content-type": "application/json; charset=utf-8", ...headers };
  return readJson(req, limit);
}

test("JSON size limits count bytes across chunks, including split UTF-8", async () => {
  const bytes = Buffer.from('"ñ"');
  for (const headers of [{}, { "content-length": "4" }]) {
    assert.deepEqual(await parse(bytes, headers, 4), { body: "ñ" });
    assert.deepEqual(await parse(bytes, headers, 3), { status: 413 });
  }
});

test("rejects malformed JSON, invalid lengths and unsupported encodings", async () => {
  const bytes = Buffer.from("{}");
  for (const length of ["-1", "1.5", "3", "bad"]) {
    assert.deepEqual(await parse(bytes, { "content-length": length }), {
      status: 400,
    });
  }
  assert.deepEqual(await parse(Buffer.from("{")), { status: 400 });
  assert.deepEqual(await parse(Buffer.from([34, 255, 34])), { status: 400 });
  assert.deepEqual(await parse(bytes, { "content-encoding": "gzip" }), {
    status: 415,
  });
});
