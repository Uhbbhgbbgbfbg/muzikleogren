// Her yayında çalışır: şarkı ve kliplerin boyutlarını worker/boyutlar.json dosyasına yazar.
import { readdirSync, statSync, writeFileSync } from "node:fs";
const kok = new URL("../public/", import.meta.url);
const boyutlar = {};
for (const klasor of ["public/songs/", "public/klipler/"])
  for (const ad of readdirSync(new URL(klasor, kok)))
    if (/\.(m4a|mp3|mp4)$/i.test(ad)) boyutlar[`/${klasor}${ad}`] = statSync(new URL(klasor + encodeURIComponent(ad), kok)).size;
writeFileSync(new URL("boyutlar.json", import.meta.url), JSON.stringify(boyutlar));
