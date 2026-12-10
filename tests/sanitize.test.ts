import { describe, expect, it } from 'vitest';
import { sanitizeRichText } from '@/lib/sanitize';

describe('sanitizeRichText（富文本白名单净化）', () => {
  it('移除「<script>alert(1)</script>」整段危险块', () => {
    const out = sanitizeRichText('<p>ok</p><script>alert(1)</script>');
    expect(out).toBe('<p>ok</p>');
    expect(out.toLowerCase()).not.toContain('script');
    expect(out).not.toContain('alert(1)');
  });

  it('img 标签不存在，因此 onerror 不出现', () => {
    const out = sanitizeRichText('<img src=x onerror=alert(1)>');
    expect(out.toLowerCase()).not.toContain('onerror');
    expect(out.toLowerCase()).not.toContain('<img');
  });

  it('javascript: href 被丢弃但文字保留', () => {
    const out = sanitizeRichText('<a href="javascript:alert(1)">x</a>');
    expect(out).toBe('<a>x</a>');
    expect(out.toLowerCase()).not.toContain('javascript');
  });

  it('style 属性被丢弃', () => {
    const out = sanitizeRichText('<p style="color:red">t</p>');
    expect(out).toBe('<p>t</p>');
    expect(out.toLowerCase()).not.toContain('style');
  });

  it('https 链接与站内相对路径保留', () => {
    const out = sanitizeRichText('<a href="https://example.com">ok</a>');
    expect(out).toBe('<a href="https://example.com">ok</a>');
    expect(sanitizeRichText('<a href="/spaces">in</a>')).toBe('<a href="/spaces">in</a>');
  });

  it('正常富文本原样保留', () => {
    const out = sanitizeRichText('<p><strong>a</strong></p>');
    expect(out).toBe('<p><strong>a</strong></p>');
  });

  it('data: 与 vbscript: 协议一律丢弃 href', () => {
    expect(sanitizeRichText('<a href="data:text/html,x">d</a>')).toBe('<a>d</a>');
    expect(sanitizeRichText('<a href="vbscript:x">v</a>')).toBe('<a>v</a>');
  });

  it('嵌套在非白名单容器内的危险标签整枚丢弃', () => {
    // div 不在白名单，标签本身丢弃；其内部的 img 同样整枚丢弃，只保留文本。
    const out = sanitizeRichText('<div><img src=x onerror=alert(1)></div>');
    expect(out.toLowerCase()).not.toContain('onerror');
    expect(out).not.toContain('<img');
    expect(out).toBe('');
  });

  it('白名单标签与文本原样保留（不误删 p）', () => {
    expect(sanitizeRichText('<p>hello</p>')).toBe('<p>hello</p>');
  });

  it('非白名单标签只丢标签，内部文本零丢失', () => {
    expect(sanitizeRichText('<p>a<b>bold</b>c</p>')).toBe('<p>aboldc</p>');
    expect(sanitizeRichText('<div>hello</div>')).toBe('hello');
  });

  it('含等号的未加引号属性正常解析，整枚丢弃', () => {
    expect(sanitizeRichText('<img src=x=y onerror=alert(1)>')).toBe('');
  });

  it('HTML 实体不被二次转义', () => {
    expect(sanitizeRichText('&amp;')).toBe('&amp;');
    expect(sanitizeRichText('&lt;script&gt;')).toBe('&lt;script&gt;');
    expect(sanitizeRichText('<p>5 &lt; 6</p>')).toBe('<p>5 &lt; 6</p>');
  });

  it('裸 & 仍被转义', () => {
    expect(sanitizeRichText('a & b')).toBe('a &amp; b');
  });

  it('未闭合的白名单容器标签在末尾补齐', () => {
    const out = sanitizeRichText('<p><strong>x');
    expect(out.match(/<strong>/g)?.length).toBe(1);
    expect(out.match(/<\/strong>/g)?.length).toBe(1);
    expect(out).toBe('<p><strong>x</strong></p>');
  });

  it('非白名单标签只丢标签、内层白名单内容保留', () => {
    expect(sanitizeRichText('<b><i>x</i></b>')).toBe('x');
    expect(sanitizeRichText('<div><p>inner</p></div>')).toBe('<p>inner</p>');
  });

  it('同类嵌套的危险块整段移除', () => {
    expect(sanitizeRichText('<style>a<style>b</style>c</style>')).toBe('');
    expect(sanitizeRichText('<script>a<script>b</script>c</script>')).toBe('');
  });

  it('危险块移除不影响相邻文本', () => {
    expect(sanitizeRichText('a<script></script>b')).toBe('ab');
    expect(sanitizeRichText('<p>hi</p><script>x</script>')).toBe('<p>hi</p>');
  });
  it('错配的危险闭合标签结束最内层危险块，其后正文保留', () => {
  // <script> 用 </style> 收尾属于错配；该闭合标签应结束最内层危险块，
  // 后面的 b 与 c 必须一起保留在输出里，不能被整段吞掉。
  expect(sanitizeRichText('a<script>x</style>b</script>c')).toBe('abc');
});

it('孤立闭合标签被丢弃', () => {
    expect(sanitizeRichText('</strong>')).toBe('');
    expect(sanitizeRichText('a</p>b')).toBe('ab');
  });
  it('未闭合的危险块退化为全转义纯文本', () => {
    const out = sanitizeRichText('<script>alert(1)');
    expect(out).toBe('&lt;script&gt;alert(1)');
    expect(out.toLowerCase()).not.toContain('<script>');
  });
});