// offline-core.mjs —— 交付代码的纯 JS 等价实现，供离线自检与 parity 测试共用。
// 与 lib/query.ts（parseFilters）、lib/spaces.ts（capacityBuckets/matchesFilters/filterSpaces）、
// lib/sanitize.ts（sanitizeRichText）逐行对应；由 tests/parity.test.ts 强制同源比对。
// 仅去掉 TS 类型标注，逻辑分支与常量一字未改；零依赖、不联网。

export const SPACE_TYPES = ['meeting', 'event', 'lounge', 'studio'];
export const CAPACITY_VALUES = ['1-10', '11-30', '31-100', '100+'];

// 与 lib/spaces.ts 的 SPACES 同一份 10 条数据（仅保留离线自检用到的字段），
// 保证离线断言跑在交付页面真实使用的数据集上，而非另造的精简集。
export const SPACES = [
  { slug: 'aurora-summit-hall', type: 'event', capacity_min: 120, capacity_max: 200 },
  { slug: 'aurora-meeting-room-a', type: 'meeting', capacity_min: 6, capacity_max: 10 },
  { slug: 'aurora-lounge-corner', type: 'lounge', capacity_min: 4, capacity_max: 8 },
  { slug: 'aurora-studio-loft', type: 'studio', capacity_min: 6, capacity_max: 10 },
  { slug: 'riverside-event-pavilion', type: 'event', capacity_min: 60, capacity_max: 90 },
  { slug: 'riverside-meeting-suite', type: 'meeting', capacity_min: 15, capacity_max: 30 },
  { slug: 'riverside-creative-studio', type: 'studio', capacity_min: 12, capacity_max: 24 },
  { slug: 'riverside-lounge-bar', type: 'lounge', capacity_min: 35, capacity_max: 50 },
  { slug: 'meridian-grand-ballroom', type: 'event', capacity_min: 150, capacity_max: 300 },
  { slug: 'meridian-meeting-pod', type: 'meeting', capacity_min: 2, capacity_max: 6 },
];

const asSearchParams = (input) =>
  input instanceof URLSearchParams ? input : new URLSearchParams(input);

export function parseFilters(input) {
  const params = asSearchParams(input);
  const filters = { types: [], capacity: undefined };

  const knownTypes = new Set(SPACE_TYPES);
  const rawTypes = params.get('types');
  if (rawTypes) {
    for (const code of rawTypes.split(',')) {
      const trimmed = code.trim();
      if (!trimmed) continue;
      if (!knownTypes.has(trimmed)) {
        console.warn('[spaces] 忽略未知的空间类型：', trimmed);
        continue;
      }
      if (!filters.types.includes(trimmed)) {
        filters.types.push(trimmed);
      }
    }
  }

  const rawCapacity = params.get('capacity');
  if (rawCapacity && CAPACITY_VALUES.includes(rawCapacity)) {
    filters.capacity = rawCapacity;
  } else if (rawCapacity) {
    console.warn('[spaces] 忽略非法的 capacity 筛选值：', rawCapacity);
  }

  return filters;
}

export const CAPACITY_RANGES = [
  { value: '1-10', lo: 1, hi: 10 },
  { value: '11-30', lo: 11, hi: 30 },
  { value: '31-100', lo: 31, hi: 100 },
  { value: '100+', lo: 101, hi: Number.POSITIVE_INFINITY },
];

export function capacityBuckets(min, max) {
  return CAPACITY_RANGES.filter((range) => min <= range.hi && max >= range.lo).map(
    (range) => range.value,
  );
}

export function matchesFilters(space, filters) {
  if (filters.types.length > 0 && !filters.types.includes(space.type)) {
    return false;
  }
  if (filters.capacity) {
    return capacityBuckets(space.capacity_min, space.capacity_max).includes(filters.capacity);
  }
  return true;
}

export function filterSpaces(spaces, filters) {
  return spaces.filter((s) => matchesFilters(s, filters));
}

const ALLOWED_TAGS = new Set(['p', 'br', 'strong', 'em', 'ul', 'ol', 'li', 'a', 'h3', 'h4']);
const DANGEROUS_BLOCKS = ['script', 'style', 'iframe', 'object', 'embed', 'svg'];
const VOID_TAGS = new Set(['br']);

const BARE_AMP = /&(?![a-zA-Z][a-zA-Z0-9]{1,31};|#\d{1,7};|#[xX][0-9a-fA-F]{1,6};)/g;

const escapeText = (value) =>
  value.replace(BARE_AMP, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const escapeAttr = (value) =>
  value.replace(BARE_AMP, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const isSafeHref = (href) => {
  const value = href.trim();
  if (!value) return false;
  if (value.startsWith('//')) return false;
  if (value.startsWith('/')) return true;
  const schemeMatch = value.match(/^([a-z][a-z0-9+.-]*):/i);
  if (!schemeMatch) return false;
  const scheme = schemeMatch[1].toLowerCase();
  return scheme === 'http' || scheme === 'https';
};

const parseAttributes = (raw) => {
  const attrs = [];
  const pattern = /([a-zA-Z][a-zA-Z0-9:_-]*)\s*(?:=\s*(?:"([^"]*)"|\x27([^\x27]*)\x27|([^\s"\x27>]+)))?/g;
  let match;
  while ((match = pattern.exec(raw)) !== null) {
    const name = match[1].toLowerCase();
    const value = match[2] ?? match[3] ?? match[4] ?? '';
    attrs.push({ name, value });
  }
  return attrs;
};

// 危险块移除：按标签深度扫描整段删除，同类嵌套时内层与外层一并清除，
// 且不影响危险块之外的相邻文本。
function removeDangerousBlocks(html) {
  const tokenPattern = /<\/?([a-zA-Z][a-zA-Z0-9]*)[^>]*>/g;
  let out = '';
  let last = 0;
  let match;
  const stack = [];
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

export function sanitizeRichText(html) {
  if (typeof html !== 'string' || !html) return '';
  const unclosed = DANGEROUS_BLOCKS.find((tag) => {
    const open = new RegExp(`<${tag}\\b`, 'i');
    const close = new RegExp(`</${tag}\\s*>`, 'i');
    return open.test(html) && !close.test(html);
  });
  if (unclosed) return escapeText(html);

  const source = removeDangerousBlocks(html);

  const output = [];
  // 开标签栈：白名单容器标签必须成对，未闭合的在末尾补齐，孤立闭合标签丢弃。
  const openTags = [];
  const tokenPattern = /<\/?([a-zA-Z][a-zA-Z0-9]*)([^>]*)>/g;
  let lastIndex = 0;
  let match;
  while ((match = tokenPattern.exec(source)) !== null) {
    const text = source.slice(lastIndex, match.index);
    if (text) output.push(escapeText(text));
    lastIndex = tokenPattern.lastIndex;

    const closing = match[0].startsWith('</');
    const tag = match[1].toLowerCase();
    const attrRaw = match[2].startsWith('/') ? '' : match[2];

    if (!ALLOWED_TAGS.has(tag)) {
      continue;
    }

    if (VOID_TAGS.has(tag)) {
      output.push(`<${tag}>`);
      continue;
    }

    if (closing) {
      const idx = openTags.lastIndexOf(tag);
      if (idx === -1) continue;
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
