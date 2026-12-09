import { Suspense } from 'react';
import type { Metadata } from 'next';
import VisitForm from './visit-form';

export const metadata: Metadata = { title: '预约参观 · 空间介绍平台' };

export default function VisitPage() {
  return (
    <Suspense fallback={<p className="page-subtitle">正在加载预约表单…</p>}>
      <VisitForm />
    </Suspense>
  );
}
