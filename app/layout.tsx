import type { Metadata } from 'next';
import 'tdesign-react/es/style/index.css';
import './globals.css';

export const metadata: Metadata = {
  title: '空间介绍平台',
  description: '会员空间介绍：列表筛选与空间详情',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
