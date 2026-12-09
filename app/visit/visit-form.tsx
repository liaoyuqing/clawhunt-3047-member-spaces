// Client component: 预约参观表单需要读取查询参数并维护本地选择状态。
'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { SPACES } from '@/lib/spaces';

export default function VisitForm() {
  const searchParams = useSearchParams();
  const rawSlug = searchParams.get('space_slug') ?? '';
  // 只接受白名单内的 slug：未命中不进入 URL 回写、不进 DOM、不进二次请求；原始串仅用于一次查找后即丢弃。
  const [selected, setSelected] = useState(() => {
    const hit = SPACES.find((space) => space.slug === rawSlug);
    if (rawSlug && !hit) {
      console.warn('[visit] 忽略非法 space_slug');
    }
    return hit?.slug ?? '';
  });
  const matched = SPACES.find((space) => space.slug === selected);

  return (
    <main className="page visit-page">
      <header className="page-header">
        <h1>预约参观</h1>
        <p className="page-subtitle">选择需要预约的空间，提交后由工作人员确认参观时段。</p>
      </header>
      <div className="visit-panel">
        <label htmlFor="visit-space">选择空间</label>
        <select
          id="visit-space"
          data-testid="visit-space-select"
          value={selected}
          onChange={(event) => setSelected(event.target.value)}
        >
          <option value="">请选择空间</option>
          {SPACES.map((space) => (
            <option key={space.slug} value={space.slug}>{space.name}</option>
          ))}
        </select>
        <p className="visit-selected" data-testid="visit-selected">
          {matched ? `已预选空间：${matched.name}` : '尚未选择空间'}
        </p>
      </div>
    </main>
  );
}
