/** Editorial photography (Unsplash licence: free commercial use). Re-run to refresh frontend/public/photos. */
import sharp from "sharp";
import fs from "node:fs";
export const PHOTOS = {
  "hands": "1596944924616-7b38e7cfac36", "aa-ear": "1600721391776-b5cd0e0048f9", "pendant-linen": "1611085583191-a3b181a88401",
  "neck-diamond": "1611652022419-a9419f74343d", "dark-portrait": "1620656798579-1984d9e87df7", "chain-black": "1633810542706-90e5ff7557be",
  "red-lip": "1531995811006-35cb42e1a022", "layers": "1610694955371-d4a3e0ce4b52", "bangles-yellow": "1583292650898-7d22cd27ca6f",
  "saree": "1610030469983-98e550d6193c", "tray": "1561828995-aa79a2db86dd", "shadow-hoops": "1617038220319-276d3cfab638",
  "magazine": "1602173574767-37ac01994b2a", "rings-tray": "1631982690223-8aa4be0a2497", "rose-bracelet": "1611591437281-460bfbe1220a",
  "halo-dark": "1605100804763-247f67b3557e", "pink-ring": "1603561591411-07134e71a2a9", "bands": "1622398925373-3f91b1e275f5",
  "temple-gold": "1601121141461-9d6647bca1ed", "pearl-box": "1515562141207-7a88fb7ce338", "flower-studs": "1626784215021-2e39ccf971cd",
  "stones": "1608042314453-ae338d80c427", "medallion": "1635767798638-3e25273a8236", "layered-chains": "1599643478518-a784e5dc4c8f",
  "ring-box": "1512163143273-bde0e3cc7407", "sapphire-drops": "1535632066927-ab7c9ab60908", "book-rings": "1584302179602-e4c3d3fd629d",
};
const dir = new URL("../frontend/public/photos/", import.meta.url);
fs.mkdirSync(dir, { recursive: true });
await Promise.all(Object.entries(PHOTOS).map(async ([name, id]) => {
  const r = await fetch(`https://images.unsplash.com/photo-${id}?w=1800&q=88&fm=jpg`);
  if (!r.ok) return console.error("failed", name, r.status);
  const b = Buffer.from(await r.arrayBuffer());
  await sharp(b).resize({ width: 1800, withoutEnlargement: true }).webp({ quality: 78 }).toFile(new URL(`${name}.webp`, dir).pathname.slice(1));
  await sharp(b).resize({ width: 800 }).webp({ quality: 76 }).toFile(new URL(`${name}-s.webp`, dir).pathname.slice(1));
}));
