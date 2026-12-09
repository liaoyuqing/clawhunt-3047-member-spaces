import { NextRequest, NextResponse } from 'next/server';
import { filterSpaces, SPACES } from '@/lib/spaces';
import { parseFilters } from '@/lib/query';

export async function GET(req: NextRequest) {
  const filters = parseFilters(req.nextUrl.searchParams);
  const items = filterSpaces(SPACES, filters);
  return NextResponse.json({ items, total: items.length });
}
