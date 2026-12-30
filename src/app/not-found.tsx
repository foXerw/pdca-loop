import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="shell narrow stack">
      <h1>找不到这条记录</h1>
      <p className="muted">链接可能已失效，或记录已被删除。</p>
      <Link className="btn primary" href="/">返回今日概览</Link>
    </main>
  );
}
