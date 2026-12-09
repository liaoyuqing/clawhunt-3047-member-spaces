import { NextRequest, NextResponse } from 'next/server';
import { getSpaceDetail } from '@/lib/spaces';

export async function GET(_req: NextRequest, { params }: { params: { slug: string } }) {
  const detail = getSpaceDetail(params.slug);
  if (!detail) {
    return NextResponse.json({ message: '空间不存在' }, { status: 404 });
  }
  return NextResponse.json(detail);
}
