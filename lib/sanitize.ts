// 富文本白名单净化：纯函数、无第三方依赖、可在 node / 服务端 / 浏览器直接运行。
// React 默认转义只覆盖 JSX 文本插值，不覆盖 dangerouslySetInnerHTML 的 __html 通道，
// 因此凡走 __html 的数据必须先经过本模块。

const ALLOWED_TAGS = new Set([
  'p', 'br', 'strong', 'em', 'ul', 'ol', 'li', 'a', 'h3', 'h4',
]);

// 危险块级内容：整段移除（连同内容），不做转义保留。
const DANGEROUS_BLOCKS = ['script', 'style', 'iframe', 'object', 'embed', 'svg'];

// 需要成对闭合判断的容器标签；自闭合标签单独处理。
const VOID_TAGS = new Set(['br']);

const escapeText = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const escapeAttr = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// href 协议白名单：http: / https: / 站内相对路径（以 / 开头且不以 // 开头）。
const isSafeHref = (href: string): boolean => {
  const value = href.trim();
  if (!value) return false;
  if (value.startsWith('//')) return false;
  if (value.startsWith('/')) return true;
  const schemeMatch = value.match(/^([a-z][a-z0-9+.-]*):/i);
  if (!schemeMatch) return false;
  const scheme = schemeMatch[1].toLowerCase();
  return scheme === 'http' || scheme === 'https';
};

interface ParsedAttribute {
  name: string;
  value: string;
}

const parseAttributes = (raw: string): ParsedAttribute[] => {
  const attrs: ParsedAttribute[] = [];
  const pattern = /([a-zA-Z][a-zA-Z0-9:_-]*)\s*(?:=\s*(?:"([^"]*)"|\x27([^\x27]*)\x27|([^\s"\x27>]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(raw)) !== null) {
    const name = match[1].toLowerCase();
    const value = match[2] ?? match[3] ?? match[4] ?? '';
    attrs.push({ name, value });
  }
  return attrs;
};

export function sanitizeRichText(html: string): string {
  if (typeof html !== 'string' || !html) return '';
  // 防御：未闭合的危险块或解析异常直接退化为全转义纯文本，绝不放行原始串。
  const unclosed = DANGEROUS_BLOCKS.find((tag) => {
    const open = new RegExp(`<${tag}\\b`, 'i');
    const close = new RegExp(`</${tag}\\s*>`, 'i');
    return open.test(html) && !close.test(html);
  });
  if (unclosed) return escapeText(html);

  let source = html;
  for (const tag of DANGEROUS_BLOCKS) {
    const block = new RegExp(`<${tag}\\b[\\s\\S]*?</${tag}\\s*>`, 'gi');
    source = source.replace(block, '');
    const selfClose = new RegExp(`<${tag}\\b[^>]*/?>`, 'gi');
    source = source.replace(selfClose, '');
  }

  const output: string[] = [];
  const tokenPattern = /<\/?([a-zA-Z][a-zA-Z0-9]*)([^>]*)>/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = tokenPattern.exec(source)) !== null) {
    const text = source.slice(lastIndex, match.index);
    if (text) output.push(escapeText(text));
    lastIndex = tokenPattern.lastIndex;

    const closing = match[0].startsWith('</');
    const tag = match[1].toLowerCase();
    const attrRaw = match[2].startsWith('/') ? '' : match[2];

    if (!ALLOWED_TAGS.has(tag)) {
      // 非白名单标签：整枚标签丢弃，内容由后续文本分支转义保留，绝不原样输出。
      continue;
    }

    if (VOID_TAGS.has(tag)) {
      output.push(`<${tag}>`);
      continue;
    }

    if (closing) {
      output.push(`</${tag}>`);
      continue;
    }

    if (tag === 'a') {
      const hrefAttr = parseAttributes(attrRaw).find((a) => a.name === 'href');
      if (hrefAttr && isSafeHref(hrefAttr.value)) {
        output.push(`<a href="${escapeAttr(hrefAttr.value.trim())}">`);
      } else {
        // href 被丢弃但文字保留：仍输出 <a> 以维持排版，不带任何 href。
        output.push('<a>');
      }
      continue;
    }

    // 其余白名单标签：丢弃所有属性（style / class / on* / data-* 一律不保留）。
    output.push(`<${tag}>`);
  }

  const tail = source.slice(lastIndex);
  if (tail) output.push(escapeText(tail));

  return output.join('');
}