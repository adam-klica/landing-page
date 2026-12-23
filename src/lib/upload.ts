import { writeFile, mkdir } from "fs/promises";
import path from "path";
import crypto from "crypto";

const UPLOAD_ROOT = process.env.UPLOAD_ROOT || path.resolve(process.cwd(), "..", "uploads");
const PUBLIC_PREFIX = "/uploads";

// Tipovi koje preglednik moze izvrsiti kao skriptu/stranicu ili server kao program: cuvaju se kao .txt
const OPASNE_EKSTENZIJE = new Set([
  "html", "htm", "xhtml", "shtml", "svg", "svgz", "xml", "xsl", "xslt", "js", "mjs", "cjs", "jsx",
  "php", "phtml", "php3", "php4", "php5", "phar", "jsp", "asp", "aspx", "cgi", "pl", "py", "rb",
  "sh", "bash", "bat", "cmd", "exe", "dll", "com", "msi", "jar", "swf", "hta", "vbs", "ps1",
]);

export async function saveUpload(file: File, subdir: string, opts?: { userId?: string }) {
  const buf = Buffer.from(await file.arrayBuffer());
  let safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_").slice(-100);
  const ext = path.extname(safeName).replace(".", "").toLowerCase();
  const mime = (file.type || "").toLowerCase();
  if (OPASNE_EKSTENZIJE.has(ext) || /html|xml|svg|javascript|ecmascript/.test(mime)) {
    safeName = `${safeName}.txt`;
  }
  const rand = crypto.randomBytes(6).toString("hex");
  const ts = Date.now();
  const filename = `${ts}-${rand}-${safeName}`;

  const relDir = opts?.userId ? path.posix.join(subdir, opts.userId) : subdir;
  const absDir = path.join(UPLOAD_ROOT, relDir);
  await mkdir(absDir, { recursive: true });

  const absPath = path.join(absDir, filename);
  await writeFile(absPath, buf);

  const url = `${PUBLIC_PREFIX}/${relDir}/${filename}`.replace(/\\/g, "/");
  const pathname = `${relDir}/${filename}`.replace(/\\/g, "/");
  return { url, pathname };
}
