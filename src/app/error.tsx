'use client';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="shell narrow stack">
      <h1>页面加载失败</h1>
      <p className="muted">请稍后再试。如果问题持续，请检查数据库和服务日志。</p>
      <button type="button" className="btn primary" onClick={reset}>重试</button>
    </main>
  );
}
