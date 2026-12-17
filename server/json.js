// Count bytes before parsing, including on requests without Content-Length.
// Use the raw data/end events exposed by Vercel's Node request helpers.
export function readJson(req, limit) {
  const type = req.headers["content-type"]?.split(";")[0].trim().toLowerCase();
  const encoding = req.headers["content-encoding"];
  if (type !== "application/json" || (encoding && encoding !== "identity"))
    return { status: 415 };
  const length = req.headers["content-length"];
  if (length !== undefined && !/^\d+$/.test(length)) return { status: 400 };
  if (Number(length) > limit) return { status: 413 };

  return new Promise((resolve) => {
    const chunks = [];
    let bytes = 0;
    req.on("aborted", () => resolve({ status: 400 }));
    req.on("error", () => resolve({ status: 400 }));
    req.on("data", (chunk) => {
      bytes += chunk.length;
      if (bytes > limit) return resolve({ status: 413 });
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (bytes > limit) return;
      if (length !== undefined && bytes !== Number(length))
        return resolve({ status: 400 });
      try {
        const text = new TextDecoder("utf-8", { fatal: true }).decode(
          Buffer.concat(chunks, bytes),
        );
        resolve({ body: JSON.parse(text) });
      } catch {
        resolve({ status: 400 });
      }
    });
  });
}
