import { Suspense } from 'react';
import SpacesList from '@/components/spaces-list';
import { SPACE_TYPES, SPACES } from '@/lib/spaces';
import { EMPTY_FILTERS } from '@/lib/query';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: '空间列表 · 空间介绍平台' };

// 列表页首屏静态生成：服务端只渲染无筛选的全量结果，
// 筛选条件由客户端从 URL 查询参数读取并发起请求，刷新与分享链接均保持筛选状态。
export default function SpacesPage() {
  return (
    <main className="page spaces-page">
      <header className="page-header">
        <h1>空间介绍</h1>
        <p className="page-subtitle">
          按空间类型与容纳人数筛选。筛选条件写入网址查询参数，支持分享链接与刷新后保持。
        </p>
      </header>
      <Suspense fallback={<p className="page-subtitle">正在加载筛选…</p>}>
        <SpacesList
          types={SPACE_TYPES}
          initialFilters={EMPTY_FILTERS}
          initialSpaces={SPACES}
          initialTotal={SPACES.length}
        />
      </Suspense>
    </main>
  );
}
