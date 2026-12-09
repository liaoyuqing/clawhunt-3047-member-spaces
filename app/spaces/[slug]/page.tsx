import Link from 'next/link';
import { notFound } from 'next/navigation';
import BookingCta from '@/components/booking-cta';
import FacilityList from '@/components/facility-list';
import Gallery from '@/components/gallery';
import SpaceHero from '@/components/space-hero';
import { DETAILS, getSpaceDetail } from '@/lib/spaces';
import { sanitizeRichText } from '@/lib/sanitize';
import type { Metadata } from 'next';

export const revalidate = 1800;

export function generateStaticParams() {
  return DETAILS.map((detail) => ({ slug: detail.slug }));
}

interface PageProps {
  params: { slug: string };
}

export function generateMetadata({ params }: PageProps): Metadata {
  const detail = getSpaceDetail(params.slug);
  return { title: detail ? `${detail.name} · 空间详情` : '空间详情' };
}

export default function SpaceDetailPage({ params }: PageProps) {
  const detail = getSpaceDetail(params.slug);
  if (!detail) notFound();

  return (
    <main className="page detail-page">
      <nav className="page-subtitle">
        <Link href="/spaces">← 返回空间列表</Link>
      </nav>

      <SpaceHero detail={detail} />

      <section className="detail-section">
        <h2>空间介绍</h2>
        {/* 富文本来自数据源，服务端渲染前必须过白名单净化；React 默认转义只覆盖文本插值，不覆盖 __html 通道。 */}
        <div
          className="detail-intro"
          dangerouslySetInnerHTML={{ __html: sanitizeRichText(detail.intro_html) }}
        />
      </section>

      <section className="detail-section">
        <h2>设施清单</h2>
        <FacilityList groups={detail.facilities_groups} />
      </section>

      <section className="detail-section">
        <h2>空间图集</h2>
        <Gallery items={detail.gallery} />
      </section>

      <BookingCta slug={detail.slug} name={detail.name} />
    </main>
  );
}
