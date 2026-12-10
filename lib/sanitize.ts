// 富文本白名单净化：纯函数、无第三方依赖、可在 node / 服务端 / 浏览器直接运行。
// React 默认转义只覆盖 JSX 文本插值，不覆盖 dangerouslySetInnerHTML 的 __html 通道，
// 因此凡走 __html 的数据必须先经过本模块。

const ALLOWED_TAGS = new Set(['p', 'br', 'strong', 'em', 'ul', 'ol', 'li', 'a', 'h3', 'h4']);

// 危险块级内容：整段移除（连同内容），不做转义保留。
const DANGEROUS_BLOCKS = ['script', 'style', 'iframe', 'object', 'embed', 'svg'];

// 需要成对闭合判断的容器标签；自闭合标签单独处理。
const VOID_TAGS = new Set(['br']);

// 只转义「裸 &」：已是实体的 &amp; &lt; &gt; &nbsp; &#65; 原样保留，避免二次转义。
const BARE_AMP = /&(?![a-zA-Z][a-zA-Z0-9]{1,31};|#\d{1,7};|#[xX][0-9a-fA-F]{1,6};)/g;

const escapeText = (value: string): string =>
  value.replace(BARE_AMP, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const escapeAttr = (value: string): string =>
  value.replace(BARE_AMP, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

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
  const pattern = /([a-zA-Z][a-zA-Z0-9:_-]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(raw)) !== null) {
    const name = match[1].toLowerCase();
    const value = match[2] ?? match[3] ?? match[4] ?? '';
    attrs.push({ name, value });
  }
  return attrs;
};

// 危险块移除：按标签深度扫描整段删除，同类嵌套时内层与外层一并清除，
// 且不影响危险块之外的相邻文本。
function removeDangerousBlocks(html: string): string {
  const tokenPattern = /<\/?([a-zA-Z][a-zA-Z0-9]*)[^>]*>/g;
  let out = '';
  let last = 0;
  let match: RegExpExecArray | null;
  const stack: string[] = [];
  while ((match = tokenPattern.exec(html)) !== null) {
    const tag = match[1].toLowerCase();
    if (!DANGEROUS_BLOCKS.includes(tag)) continue;
    if (stack.length === 0) out += html.slice(last, match.index);
    const isClose = match[0].startsWith('</');
    const selfClosing = match[0].endsWith('/>');
    if (isClose) {
      const idx = stack.lastIndexOf(tag);
      if (idx !== -1) stack.length = idx;
      // 错配的危险闭合标签（如 <script> 后用 </style> 收尾）也结束最内层危险块，
      // 避免把闭合标签之后的正文一并吞掉。
      else if (stack.length > 0) stack.length -= 1;
    } else if (!selfClosing) {
      stack.push(tag);
    }
    last = tokenPattern.lastIndex;
  }
  if (stack.length === 0) out += html.slice(last);
  return out;
}

export function sanitizeRichText(html: string): string {
  if (typeof html !== 'string' || !html) return '';
  // 防御：未闭合的危险块或解析异常直接退化为全转义纯文本，绝不放行原始串。
  const unclosed = DANGEROUS_BLOCKS.find((tag) => {
    const open = new RegExp(`<${tag}\\b`, 'i');
    const close = new RegExp(`</${tag}\\s*>`, 'i');
    return open.test(html) && !close.test(html);
  });
  if (unclosed) return escapeText(html);

  const source = removeDangerousBlocks(html);

  const output: string[] = [];
  // 开标签栈：白名单容器标签必须成对，未闭合的在末尾补齐，孤立闭合标签丢弃。
  const openTags: string[] = [];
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
      const idx = openTags.lastIndexOf(tag);
      if (idx === -1) continue; // 孤立闭合标签：丢弃
      while (openTags.length > idx) {
        output.push(`</${openTags.pop()}>`);
      }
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
    } else {
      output.push(`<${tag}>`);
    }
    openTags.push(tag);
  }

  const tail = source.slice(lastIndex);
  if (tail) output.push(escapeText(tail));

  // 末尾补齐未闭合的白名单容器标签，保证输出是良构 HTML。
  while (openTags.length) {
    output.push(`</${openTags.pop()}>`);
  }

  return output.join('');
}
