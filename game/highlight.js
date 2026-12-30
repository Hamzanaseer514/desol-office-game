// Small syntax colouring for the editor.
const escape = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const TOKENS = /(\/\/[^\n]*)|('[^'\n]*'|`[^`\n]*`)|\b(export|import|from|function|return|if|else|const|let)\b|\b(\d+)\b|\b([a-zA-Z_]\w*)(?=\()/g;
const CLASSES = ['com', 'str', 'key', 'num', 'fn'];

export function highlight(code) {
  let out = '', last = 0;
  for (const match of code.matchAll(TOKENS)) {
    const group = match.slice(1).findIndex(Boolean);
    out += escape(code.slice(last, match.index)) + `<span class="${CLASSES[group]}">${escape(match[0])}</span>`;
    last = match.index + match[0].length;
  }
  return out + escape(code.slice(last));
}
