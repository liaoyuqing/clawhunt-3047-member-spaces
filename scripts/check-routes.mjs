#!/usr/bin/env node
// 构建产物路由自检：/spaces 与每个详情页返回 200，未知 slug 返回 404。
import { hostname } from 'node:os';

const PORT = Number(process.env.CHECK_PORT || 3100);
const BASE = process.env.CHECK_BASE_URL || `http://${hostname()}:${PORT}`;

const { SPACES } = await import('../lib/spaces.ts');

const routes = [...SPACES.map((space) => `/spaces/${space.slug}`), '/spaces'];

const results = [];
for (const route of routes) {
  try {
    const res = await fetch(`${BASE}${route}`, { redirect: 'manual' });
    results.push({ route, expected: 200, actual: res.status, ok: res.status === 200 });
  } catch (error) {
    results.push({ route, expected: 200, actual: 'error', ok: false, error: String(error) });
  }
}

try {
  const missing = await fetch(`${BASE}/spaces/definitely-unknown-space`, { redirect: 'manual' });
  results.push({ route: '/spaces/definitely-unknown-space', expected: 404, actual: missing.status, ok: missing.status === 404 });
} catch (error) {
  results.push({ route: '/spaces/definitely-unknown-space', expected: 404, actual: 'error', ok: false, error: String(error) });
}

let failed = 0;
for (const item of results) {
  if (!item.ok) failed += 1;
  console.log(`${item.ok ? 'PASS' : 'FAIL'} ${item.route} expected=${item.expected} actual=${item.actual}`);
}

console.log(`\n路由自检：${results.length - failed}/${results.length} 通过`);
if (failed > 0) {
  process.exit(1);
}
