import { NextResponse } from 'next/server';
import { SPACE_TYPES } from '@/lib/spaces';

export const dynamic = 'force-static';

export async function GET() {
  return NextResponse.json(SPACE_TYPES);
}
