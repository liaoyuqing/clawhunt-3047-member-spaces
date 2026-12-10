import type {
  CapacityFilter,
  Filters,
  Facility,
  SpaceDetail,
  SpaceSummary,
  SpaceType,
  SpacesResponse,
} from './types';

export const SPACE_TYPES: SpaceType[] = [
  { code: 'meeting', name: '会议' },
  { code: 'event', name: '活动' },
  { code: 'lounge', name: '休闲' },
  { code: 'studio', name: '创作' },
];

const FACILITY_NAMES: Record<string, string> = {
  stage: '舞台',
  sound: '音响',
  wifi: '无线网络',
  parking: '停车场',
  catering: '茶歇',
  projector: '投影',
  whiteboard: '白板',
  video: '视频会议',
  lounge_seat: '休闲座',
  daylight: '自然采光',
};

function facilities(codes: string[]): Facility[] {
  return codes.map((code) => ({ code, name: FACILITY_NAMES[code] ?? code, icon: code }));
}

export const SPACES: SpaceSummary[] = [
  {
    slug: 'aurora-summit-hall',
    name: '极光峰会厅',
    type: 'event',
    type_name: '活动',
    cover_url: 'aurora-summit',
    capacity_min: 120,
    capacity_max: 200,
    facilities: facilities(['stage', 'sound', 'wifi', 'parking', 'catering']),
  },
  {
    slug: 'aurora-meeting-room-a',
    name: '极光会议室 A',
    type: 'meeting',
    type_name: '会议',
    cover_url: 'aurora-meeting-a',
    capacity_min: 6,
    capacity_max: 10,
    facilities: facilities(['projector', 'whiteboard', 'video']),
  },
  {
    slug: 'aurora-lounge-corner',
    name: '极光休闲角',
    type: 'lounge',
    type_name: '休闲',
    cover_url: 'aurora-lounge',
    capacity_min: 4,
    capacity_max: 8,
    facilities: facilities(['lounge_seat', 'wifi', 'catering']),
  },
  {
    slug: 'aurora-studio-loft',
    name: '极光创作阁楼',
    type: 'studio',
    type_name: '创作',
    cover_url: 'aurora-studio',
    capacity_min: 6,
    capacity_max: 10,
    facilities: facilities(['daylight', 'whiteboard', 'wifi', 'sound']),
  },
  {
    slug: 'riverside-event-pavilion',
    name: '江畔活动亭',
    type: 'event',
    type_name: '活动',
    cover_url: 'riverside-pavilion',
    capacity_min: 60,
    capacity_max: 90,
    facilities: facilities(['stage', 'sound', 'parking', 'catering']),
  },
  {
    slug: 'riverside-meeting-suite',
    name: '江畔会议套间',
    type: 'meeting',
    type_name: '会议',
    cover_url: 'riverside-meeting',
    capacity_min: 15,
    capacity_max: 30,
    facilities: facilities(['projector', 'video', 'whiteboard', 'wifi']),
  },
  {
    slug: 'riverside-creative-studio',
    name: '江畔创作工坊',
    type: 'studio',
    type_name: '创作',
    cover_url: 'riverside-studio',
    capacity_min: 12,
    capacity_max: 24,
    facilities: facilities(['daylight', 'whiteboard', 'sound']),
  },
  {
    slug: 'riverside-lounge-bar',
    name: '江畔休闲吧',
    type: 'lounge',
    type_name: '休闲',
    cover_url: 'riverside-lounge',
    capacity_min: 35,
    capacity_max: 50,
    facilities: facilities(['lounge_seat', 'catering', 'wifi', 'parking']),
  },
  {
    slug: 'meridian-grand-ballroom',
    name: '子午大宴会厅',
    type: 'event',
    type_name: '活动',
    cover_url: 'meridian-ballroom',
    capacity_min: 150,
    capacity_max: 300,
    facilities: facilities(['stage', 'sound', 'wifi', 'parking', 'catering']),
  },
  {
    slug: 'meridian-meeting-pod',
    name: '子午会议舱',
    type: 'meeting',
    type_name: '会议',
    cover_url: 'meridian-pod',
    capacity_min: 2,
    capacity_max: 6,
    facilities: facilities(['video', 'whiteboard']),
  },
];

function detailFor(summary: SpaceSummary, intro: string, groups: { group_name: string; items: Facility[] }[], galleryCount: number): SpaceDetail {
  const gallery = Array.from({ length: galleryCount }, (_, i) => ({
    url: `${summary.cover_url}-g${i + 1}`,
    alt: `${summary.name} 现场图 ${i + 1}`,
  }));
  return { ...summary, intro_html: intro, facilities_groups: groups, gallery };
}

export const DETAILS: SpaceDetail[] = [
  detailFor(SPACES[0], '<p>极光峰会厅位于平台顶层，可承办年度峰会、产品发布与大型交流活动，配套专业舞台与音响系统。</p>', [
    { group_name: '空间配套', items: facilities(['stage', 'sound', 'wifi']) },
    { group_name: '附加服务', items: facilities(['parking', 'catering']) },
  ], 4),
  detailFor(SPACES[1], '<p>极光会议室 A 为小型封闭式会议空间，配备投影与白板，适合日常例会与评审。</p>', [
    { group_name: '会议设备', items: facilities(['projector', 'whiteboard', 'video']) },
  ], 3),
  detailFor(SPACES[2], '<p>极光休闲角提供安静的会客与休憩区域，适合非正式交流与短暂放松。</p>', [
    { group_name: '空间配套', items: facilities(['lounge_seat', 'wifi']) },
    { group_name: '附加服务', items: facilities(['catering']) },
  ], 3),
  detailFor(SPACES[3], '<p>极光创作阁楼拥有大面积自然采光，适合内容创作、工作坊与小型头脑风暴。</p>', [
    { group_name: '空间配套', items: facilities(['daylight', 'whiteboard']) },
    { group_name: '音视频', items: facilities(['wifi', 'sound']) },
  ], 4),
  detailFor(SPACES[4], '<p>江畔活动亭临水而建，适合中型发布会、沙龙与团建活动，配套舞台与停车。</p>', [
    { group_name: '空间配套', items: facilities(['stage', 'sound']) },
    { group_name: '附加服务', items: facilities(['parking', 'catering']) },
  ], 4),
  detailFor(SPACES[5], '<p>江畔会议套间为中型会议空间，支持视频会议与分组讨论，采光充足。</p>', [
    { group_name: '会议设备', items: facilities(['projector', 'video', 'whiteboard']) },
    { group_name: '空间配套', items: facilities(['wifi']) },
  ], 4),
  detailFor(SPACES[6], '<p>江畔创作工坊面向内容团队开放，配备白板与基础音响，可灵活布置。</p>', [
    { group_name: '空间配套', items: facilities(['daylight', 'whiteboard', 'sound']) },
  ], 3),
  detailFor(SPACES[7], '<p>江畔休闲吧为开放式社交空间，提供茶歇与高速网络，适合会间休整。</p>', [
    { group_name: '空间配套', items: facilities(['lounge_seat', 'wifi']) },
    { group_name: '附加服务', items: facilities(['catering', 'parking']) },
  ], 4),
  detailFor(SPACES[8], '<p>子午大宴会厅为平台最大活动空间，可承接年会、庆典与大型展览，舞台与音响配置完备。</p>', [
    { group_name: '空间配套', items: facilities(['stage', 'sound', 'wifi']) },
    { group_name: '附加服务', items: facilities(['parking', 'catering']) },
  ], 5),
  detailFor(SPACES[9], '<p>子午会议舱为极小型封闭会议空间，适合两人至六人的快速沟通与决策。</p>', [
    { group_name: '会议设备', items: facilities(['video', 'whiteboard']) },
  ], 2),
];

export function getTypeName(code: string): string {
  return SPACE_TYPES.find((t) => t.code === code)?.name ?? code;
}

export function getSpaceSummary(slug: string): SpaceSummary | undefined {
  return SPACES.find((s) => s.slug === slug);
}

export function getSpaceDetail(slug: string): SpaceDetail | undefined {
  return DETAILS.find((d) => d.slug === slug);
}

// 容纳人数档位区间：1-10 = [1,10]、11-30 = [11,30]、31-100 = [31,100]、100+ = [101,+∞)，四档互不重叠且并集覆盖全部容量。
const CAPACITY_RANGES: { value: CapacityFilter; lo: number; hi: number }[] = [
  { value: '1-10', lo: 1, hi: 10 },
  { value: '11-30', lo: 11, hi: 30 },
  { value: '31-100', lo: 31, hi: 100 },
  { value: '100+', lo: 101, hi: Number.POSITIVE_INFINITY },
];

// 空间可容纳区间与档位区间有交集即归入该档，跨档空间（如 10-20 人）会同时命中多个档位。
export function capacityBuckets(min: number, max: number): CapacityFilter[] {
  return CAPACITY_RANGES.filter((range) => min <= range.hi && max >= range.lo).map(
    (range) => range.value,
  );
}

export function matchesFilters(space: SpaceSummary, filters: Filters): boolean {
  if (filters.types.length > 0 && !filters.types.includes(space.type)) {
    return false;
  }
  if (filters.capacity) {
    return capacityBuckets(space.capacity_min, space.capacity_max).includes(filters.capacity);
  }
  return true;
}

export function filterSpaces(spaces: SpaceSummary[], filters: Filters): SpaceSummary[] {
  return spaces.filter((s) => matchesFilters(s, filters));
}

export const MAX_FACILITY_ICONS = 3;

export function topFacilities(
  facilities: Facility[],
  limit = MAX_FACILITY_ICONS,
): { shown: Facility[]; extra: number } {
  const shown = facilities.slice(0, limit);
  return { shown, extra: facilities.length - shown.length };
}

export async function fetchSpaceTypes(): Promise<SpaceType[]> {
  const res = await fetch('/api/site/space-types', { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`空间类型接口返回 ${res.status}`);
  return (await res.json()) as SpaceType[];
}

export async function fetchSpaces(filters: Filters): Promise<SpacesResponse> {
  const params = new URLSearchParams();
  if (filters.types.length > 0) params.set('types', filters.types.join(','));
  if (filters.capacity) params.set('capacity', filters.capacity);
  const qs = params.toString();
  const res = await fetch(`/api/site/spaces${qs ? `?${qs}` : ''}`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`空间列表接口返回 ${res.status}`);
  return (await res.json()) as SpacesResponse;
}

export async function fetchSpaceDetail(slug: string): Promise<SpaceDetail | null> {
  const res = await fetch(`/api/site/spaces/${encodeURIComponent(slug)}`, {
    headers: { Accept: 'application/json' },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`空间详情接口返回 ${res.status}`);
  return (await res.json()) as SpaceDetail;
}
