import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'pdca-loop · 计划-实施-总结',
    short_name: 'pdca-loop',
    description: 'PDCA 闭环式个人计划管理',
    start_url: '/',
    display: 'standalone',
    background_color: '#f6f8f6',
    theme_color: '#146653',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
