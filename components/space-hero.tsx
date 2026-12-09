// Client component: 详情页顶部核心区使用 TDesign 组件，TDesign 仅能在客户端组件中渲染。
'use client';

import { Tag } from 'tdesign-react';
import SpaceCover from './space-cover';
import type { SpaceDetail } from '@/lib/types';

interface SpaceHeroProps {
  detail: SpaceDetail;
}

export default function SpaceHero({ detail }: SpaceHeroProps) {
  return (
    <section className="detail-hero">
      <div className="detail-hero__info">
        <h1>{detail.name}</h1>
        <div className="detail-hero__meta">
          <Tag theme="primary" variant="light">{detail.type_name}</Tag>
          <span>容纳 {detail.capacity_min}–{detail.capacity_max} 人</span>
        </div>
      </div>
      <div className="detail-hero__cover">
        <SpaceCover seed={detail.cover_url} name={detail.name} ratio="16/9" />
      </div>
    </section>
  );
}
