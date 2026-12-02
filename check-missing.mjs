import fs from "node:fs";
const en = JSON.parse(fs.readFileSync("messages/en.json", "utf8"));
const ar = JSON.parse(fs.readFileSync("messages/ar.json", "utf8"));
function collect(obj, prefix = "") {
  let keys = [];
  for (const k of Object.keys(obj)) {
    const p = prefix ? prefix + "." + k : k;
    if (typeof obj[k] === "object" && obj[k] !== null && !Array.isArray(obj[k]))
      keys.push(...collect(obj[k], p));
    else keys.push(p);
  }
  return keys;
}
const enKeys = collect(en);
const arKeys = collect(ar);
const missing = enKeys.filter((k) => !arKeys.includes(k));
console.log("Missing count", missing.length);
console.log(
  missing
    .filter(
      (k) =>
        k.startsWith("analytics") ||
        k.startsWith("settings") ||
        k.startsWith("profile") ||
        k.startsWith("notifications") ||
        k.startsWith("orders"),
    )
    .join("\n"),
);
