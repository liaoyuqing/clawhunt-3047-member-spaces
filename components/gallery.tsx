// Client component: 图集缩略图与大图查看需要本地交互状态。
'use client';

import { useState } from 'react';
import SpaceCover from './space-cover';
import type { GalleryItem } from '@/lib/types';

interface GalleryProps {
  items: GalleryItem[];
}

export default function Gallery({ items }: GalleryProps) {
  const [active, setActive] = useState<number | null>(null);

  return (
    <section className="gallery" aria-label="空间图集">
      <div className="gallery__thumbs">
        {items.map((item, index) => (
          <button
            key={item.url}
            type="button"
            className="gallery__thumb"
            onClick={() => setActive(index)}
            aria-label={`查看大图：${item.alt}`}
          >
            <SpaceCover seed={item.url} name={item.alt} ratio="4/3" />
          </button>
        ))}
      </div>

      {active !== null && (
        <div
          className="gallery__lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={items[active].alt}
          onClick={() => setActive(null)}
        >
          <SpaceCover seed={items[active].url} name={items[active].alt} ratio="16/10" />
          <button type="button" className="gallery__close" onClick={() => setActive(null)}>
            关闭
          </button>
        </div>
      )}
    </section>
  );
}
