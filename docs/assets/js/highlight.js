// Crisp HTML-selectable syntax highlighter for Zoren and REPL snippets.
const KW_DECL = new Set([
  "flow", "bind", "flex", "model", "enum", "ability", "grant",
  "bring", "chamber", "open", "async", "await", "spawn", "null", "self",
]);
const KW_CTRL = new Set([
  "if", "else", "while", "repeat", "for", "in", "deliver",
  "assess", "case", "divert", "catch", "ensure", "escape", "continue",
]);
const KW_BOOL = new Set(["true", "false"]);
const KW_TY = new Set([
  "Int", "Float", "Text", "Bool", "Void", "Byte", "Rune", "Nothing",
  "I8", "I16", "I32", "I64", "U8", "U16", "U32", "U64", "F32", "F64",
]);

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function highlightString(raw) {
  return raw.replace(/\{([a-zA-Z0-9_:.()+\-*/ ]+)\}/g, '<span class="tok-interp">{$1}</span>');
}

export function highlightCode(src, { lang = "ZOREN", activeLines = [] } = {}) {
  const activeSet = new Set(activeLines);
  const lines = String(src).split("\n");
  const tokenRe =
    /(\/\/.*$|#.*$|"(?:\\.|[^"\\])*"|\b0x[0-9a-fA-F]+\b|\b0b[01]+\b|\b\d+(?:\.\d+)?\b|\b[a-zA-Z_][a-zA-Z0-9_]*\b|\|>|->|=>|::|<<|>>|==|!=|<=|>=|&&|\|\||[+\-*/%&|^~!<>]=?)/gm;

  return lines
    .map((line, idx) => {
      const lineNo = idx + 1;
      const isActive = activeSet.has(lineNo);
      let out = "";
      let last = 0;
      tokenRe.lastIndex = 0;
      let m;

      while ((m = tokenRe.exec(line)) !== null) {
        if (m.index > last) out += escapeHtml(line.slice(last, m.index));
        const tok = m[0];
        const nextChar = line[m.index + tok.length];
        let cls = "";

        if (tok.startsWith("//") || (lang !== "ZOREN" && tok.startsWith("#"))) {
          out += `<span class="tok-cmt">${escapeHtml(tok)}</span>`;
          last = m.index + tok.length;
          continue;
        }
        if (tok.startsWith('"')) {
          out += `<span class="tok-str">${highlightString(escapeHtml(tok))}</span>`;
          last = m.index + tok.length;
          continue;
        }
        if (/^(0x|0b|\d)/.test(tok)) {
          cls = "tok-num";
        } else if (tok === "post" && nextChar === "(") {
          cls = "tok-post";
        } else if (KW_DECL.has(tok)) {
          cls = "tok-kw";
        } else if (KW_CTRL.has(tok)) {
          cls = "tok-ctrl";
        } else if (KW_BOOL.has(tok)) {
          cls = "tok-bool";
        } else if (KW_TY.has(tok) || (/^[A-Z][a-zA-Z0-9_]*$/.test(tok) && !/^[A-Z0-9_]+$/.test(tok))) {
          cls = "tok-ty";
        } else if (/^(\|>|->|=>|::|<<|>>|==|!=|<=|>=|&&|\|\||[+\-*/%&|^~!<>]=?)$/.test(tok)) {
          cls = "tok-op";
        } else if (/^[a-zA-Z_]/.test(tok) && nextChar === "(") {
          cls = "tok-fn";
        }

        out += cls ? `<span class="${cls}">${escapeHtml(tok)}</span>` : escapeHtml(tok);
        last = m.index + tok.length;
      }

      if (last < line.length) out += escapeHtml(line.slice(last));
      return `<div class="code-line${isActive ? " is-active" : ""}" data-line="${lineNo}"><span class="code-ln" aria-hidden="true">${lineNo}</span><span class="code-text">${out || " "}</span></div>`;
    })
    .join("");
}
