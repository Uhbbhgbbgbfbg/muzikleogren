import boyutlar from "./boyutlar.json";

// Şarkı ve klipleri parça parça (HTTP Range) sunar.
// Cloudflare statik dosyalarda Range desteklemez; Safari/iPhone video için buna ihtiyaç duyar.
export default {
  async fetch(request, env) {
    const range = request.headers.get("Range");
    const headers = new Headers(request.headers);
    headers.delete("Range");
    headers.delete("If-Range");
    const asset = await env.ASSETS.fetch(new Request(request, { headers }));

    const size = boyutlar[decodeURIComponent(new URL(request.url).pathname)];
    if (asset.status !== 200 || !size) return asset;

    const out = new Headers(asset.headers);
    out.set("Accept-Ranges", "bytes");

    const m = request.method === "GET" && range && /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (!m || (!m[1] && !m[2])) return new Response(asset.body, { status: 200, headers: out });

    const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
    const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    if (start >= size || start > end) {
      await asset.body.cancel();
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }

    out.set("Content-Range", `bytes ${start}-${end}/${size}`);
    out.set("Content-Length", String(end - start + 1));
    const { readable, writable } = new FixedLengthStream(end - start + 1);
    copyRange(asset.body, writable, start, end - start + 1).catch(() => {});
    return new Response(readable, { status: 206, headers: out });
  },
};

async function copyRange(body, writable, skip, length) {
  const reader = body.getReader();
  const writer = writable.getWriter();
  try {
    while (length > 0) {
      const { done, value } = await reader.read();
      if (done) break;
      if (skip >= value.byteLength) {
        skip -= value.byteLength;
        continue;
      }
      const part = value.subarray(skip, skip + length);
      skip = 0;
      length -= part.byteLength;
      await writer.write(part);
    }
    await writer.close();
  } catch (err) {
    await writer.abort(err).catch(() => {});
    throw err;
  } finally {
    await reader.cancel().catch(() => {});
  }
}
