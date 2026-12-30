export function ProgressBar({ value, target }: { value: number; target?: number | null }) {
  const pct = target && target > 0 ? Math.max(0, Math.min(100, Math.round(value / target * 100))) : 0;
  return (
    <div className="progress-wrap">
      <div className="progress" role="progressbar" aria-label="目标进度" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div style={{ width: `${pct}%` }} />
      </div>
      <span>{pct}%</span>
    </div>
  );
}
