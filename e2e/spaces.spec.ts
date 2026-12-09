import { expect, test } from '@playwright/test';

const SHOT_DIR = 'docs/screenshots';
const TOTAL_SPACES = 10;
const MEETING_COUNT = 3;
const EVENT_COUNT = 3;

test.describe('空间列表与详情', () => {

  test('列表页首屏展示全部空间卡片', async ({ page }) => {
    await page.goto('/spaces');
    await expect(page.getByTestId('space-card')).toHaveCount(TOTAL_SPACES);
    await page.screenshot({ path: `${SHOT_DIR}/spaces-list.png`, fullPage: true });
  });

  test('AC1 设置筛选会刷新页面，筛选条件与结果保持不变', async ({ page }) => {
    await page.goto('/spaces');
    await expect(page.getByTestId('space-card')).toHaveCount(TOTAL_SPACES);

    await page.getByRole('checkbox', { name: '会议' }).click();

    await expect(page).toHaveURL(/\?types=meeting/);
    await expect(page.getByTestId('space-card')).toHaveCount(MEETING_COUNT);
    await expect(page.getByRole('checkbox', { name: '会议' })).toHaveAttribute('aria-checked', 'true');

    const beforeCards = await page.getByTestId('space-card').all();
    const beforeSlugs = await Promise.all(beforeCards.map((card) => card.getAttribute('data-space-slug')));

    await page.reload();

    await expect(page).toHaveURL(/\?types=meeting/);
    await expect(page.getByTestId('space-card')).toHaveCount(MEETING_COUNT);
    await expect(page.getByRole('checkbox', { name: '会议' })).toHaveAttribute('aria-checked', 'true');
    const afterCards = await page.getByTestId('space-card').all();
    const afterSlugs = await Promise.all(afterCards.map((card) => card.getAttribute('data-space-slug')));
    expect(afterSlugs).toEqual(beforeSlugs);

    await page.screenshot({ path: `${SHOT_DIR}/ac1-filter-persist.png`, fullPage: true });
  });

  test('筛选后结果截图', async ({ page }) => {
    await page.goto('/spaces?types=meeting,event&capacity=11-30');
    await expect(page.getByTestId('space-card')).toHaveCount(1);
    await expect(page).toHaveURL(/types=meeting,event/);
    await expect(page).toHaveURL(/capacity=11-30/);
    await page.screenshot({ path: `${SHOT_DIR}/spaces-filtered.png`, fullPage: true });
  });

  test('空状态截图：无匹配时展示空状态与清除筛选', async ({ page }) => {
    await page.goto('/spaces?types=meeting&capacity=100%2B');
    await expect(page.getByTestId('space-card')).toHaveCount(0);
    await expect(page.getByRole('status').first()).toBeVisible();
    await expect(page.getByText('没有符合条件的空间')).toBeVisible();
    await page.screenshot({ path: `${SHOT_DIR}/spaces-empty.png`, fullPage: true });
  });

  test('AC3 空状态截图中可见「清除筛选」按钮，点击后恢复全部结果', async ({ page }) => {
    await page.goto('/spaces');
    await expect(page.getByTestId('space-card')).toHaveCount(TOTAL_SPACES);

    // 筛选状态下同样可见「清除筛选」按钮。
    await page.getByRole('checkbox', { name: '活动' }).click();
    await expect(page).toHaveURL(/\?types=event/);
    await expect(page.getByTestId('space-card')).toHaveCount(EVENT_COUNT);
    await expect(page.getByTestId('clear-filters-bar')).toBeVisible();

    // 空状态：进入无匹配结果的筛选条件，截图中可见「清除筛选」按钮。
    await page.goto('/spaces?types=meeting&capacity=100%2B');
    await expect(page.getByTestId('space-card')).toHaveCount(0);
    await expect(page.getByText('没有符合条件的空间')).toBeVisible();
    const clearButton = page.getByTestId('clear-filters');
    await expect(clearButton).toBeVisible();
    await expect(clearButton).toHaveText('清除筛选');
    await page.screenshot({ path: `${SHOT_DIR}/ac3-clear-filter.png`, fullPage: true });

    await clearButton.click();
    await expect(page).toHaveURL(/\/spaces$/);
    await expect(page.getByTestId('space-card')).toHaveCount(TOTAL_SPACES);
    await expect(page.getByRole('checkbox', { name: '活动' })).toHaveAttribute('aria-checked', 'false');
  });

  test('详情页截图：核心区、设施清单、图集与预约按钮', async ({ page }) => {
    await page.goto('/spaces/aurora-summit-hall');
    await expect(page.getByRole('heading', { name: '极光峰会厅' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '空间介绍' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '设施清单' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '空间图集' })).toBeVisible();
    await expect(page.getByTestId('booking-visit')).toBeVisible();
    await expect(page.getByTestId('booking-visit')).toHaveText('预约参观');
    await page.screenshot({ path: `${SHOT_DIR}/space-detail.png`, fullPage: true });
  });

  test('AC2 从详情页点击「预约参观」，/visit 页面已预选对应空间', async ({ page }) => {
    await page.goto('/spaces/riverside-meeting-suite');
    await expect(page.getByTestId('booking-visit')).toBeVisible();

    await page.getByTestId('booking-visit').click();

    await page.waitForURL(/\/visit\?space_slug=riverside-meeting-suite/);
    const select = page.getByTestId('visit-space-select');
    await expect(select).toHaveValue('riverside-meeting-suite');
    await expect(page.getByTestId('visit-selected')).toContainText('江畔会议套间');

    await page.screenshot({ path: `${SHOT_DIR}/ac2-visit-preselected.png`, fullPage: true });
  });


  test('/visit 忽略非法 space_slug：选择框为空且页面不出现原始串', async ({ page }) => {
    const bad = encodeURIComponent('<script>alert(1)</script>');
    await page.goto('/visit?space_slug=' + bad);
    const select = page.getByTestId('visit-space-select');
    await expect(select).toHaveValue('');
    await expect(page.getByTestId('visit-selected')).toContainText('尚未选择空间');
    await expect(page.locator('body')).not.toContainText('<script>');
  });

  test('未知 slug 详情页返回 404 状态', async ({ page }) => {
    const response = await page.goto('/spaces/definitely-unknown-space');
    expect(response?.status()).toBe(404);
  });
});
