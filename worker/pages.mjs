// Cloudflare Pages yayın adımı: worker/index.js kodunu boyut listesiyle birleştirip public/_worker.js yapar.
import "./boyutlar.mjs";
import { readFileSync, writeFileSync } from "node:fs";
const oku = (ad) => readFileSync(new URL(ad, import.meta.url), "utf8");
const satir = 'import boyutlar from "./boyutlar.json";';
const kod = oku("index.js");
if (!kod.includes(satir)) throw new Error("worker/index.js içinde boyutlar satırı bulunamadı");
writeFileSync(new URL("../public/_worker.js", import.meta.url), kod.replace(satir, `const boyutlar = ${oku("boyutlar.json")};`));
writeFileSync(new URL("../public/_routes.json", import.meta.url), JSON.stringify({ version: 1, include: ["/public/klipler/*", "/public/songs/*"], exclude: ["/public/klipler/*.jpg"] }));
