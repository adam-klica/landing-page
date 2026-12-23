// Mali sanitizer za HTML koji unose korisnici (npr. opis profila) prije prikaza u admin panelu.
// Dozvoljene su samo jednostavne oznake bez atributa (osim http/https/mailto href na <a>);
// sve ostalo se izbacuje, a svaki preostali < i > u tekstu se escape-uje.
const DOZVOLJENO = new Set(["p", "br", "b", "strong", "i", "em", "u", "ul", "ol", "li", "h1", "h2", "h3", "h4", "blockquote", "span", "div"]);

function escText(s: string): string {
  return s.replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function sanitizeHtml(input: unknown): string {
  if (typeof input !== "string" || input === "") return "";
  // izbaci sadrzaj script/style/iframe/object/embed blokova u cjelini
  let html = input.replace(/<(script|style|iframe|object|embed|noscript|template)\b[\s\S]*?<\/\1\s*>/gi, "");
  const tag = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g;
  let out = "";
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = tag.exec(html)) !== null) {
    out += escText(html.slice(last, m.index));
    last = m.index + m[0].length;
    const zatvara = m[1] === "/";
    const ime = m[2].toLowerCase();
    if (DOZVOLJENO.has(ime)) {
      out += zatvara ? `</${ime}>` : `<${ime}>`;
    } else if (ime === "a") {
      if (zatvara) {
        out += "</a>";
      } else {
        const h = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(m[3]);
        const url = (h?.[1] ?? h?.[2] ?? h?.[3] ?? "").trim();
        out += /^(https?:\/\/|mailto:)/i.test(url) && !/[<>"'`\s]/.test(url)
          ? `<a href="${url}" target="_blank" rel="noopener noreferrer nofollow">`
          : "<a>";
      }
    }
    // sve ostale oznake se izbacuju
  }
  out += escText(html.slice(last));
  return out;
}
