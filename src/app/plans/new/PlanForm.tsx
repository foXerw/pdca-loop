'use client';

import { useActionState, useState } from 'react';
import { createPlanAction, updatePlanAction } from '@/app/actions';
import { FormMessage } from '@/app/ui/FormMessage';

const templates = [
  ['deadline-quant', '终点·量化'], ['milestone', '终点·里程碑'], ['daily', '每日练习'],
  ['weekly', '每周练习'], ['custom', '自定义'],
] as const;

type EditablePlan = {
  id: string; title: string; description: string; cadence: string; cadenceTimes: number | null;
  targetValue: number | null; targetUnit: string | null; dueAt: string;
};

export function PlanForm({ initialTemplate, plan }: { initialTemplate?: string; plan?: EditablePlan }) {
  const [state, action, pending] = useActionState(plan ? updatePlanAction : createPlanAction, {});
  const [title, setTitle] = useState(plan?.title ?? '');
  const [description, setDescription] = useState(plan?.description ?? '');
  const [value, setValue] = useState(String(plan?.targetValue ?? ''));
  const [unit, setUnit] = useState(plan?.targetUnit ?? '');
  const [dueAt, setDueAt] = useState(plan?.dueAt ?? '');
  const [times, setTimes] = useState(String(plan?.cadenceTimes ?? 3));
  const preset = templates.find(([value]) => value === initialTemplate)?.[0] ?? 'deadline-quant';
  const [template, setTemplate] = useState(plan ? 'custom' : preset);
  const [cadence, setCadence] = useState(plan?.cadence ?? 'none');
  const custom = template === 'custom';
  const showTarget = template === 'deadline-quant' || custom;
  const weekly = template === 'weekly' || (custom && cadence === 'weekly');
  return (
    <form action={action} className="stack">
      {plan ? <input type="hidden" name="id" value={plan.id} /> : (
        <fieldset>
          <legend>模板</legend>
          <div className="options">
            {templates.map(([value, label]) => (
              <label key={value}>
                <input type="radio" name="template" value={value} checked={template === value}
                  onChange={() => setTemplate(value)} />{label}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <label className="field">标题
        <input name="title" required maxLength={200} placeholder="给计划起个名字" value={title} onChange={e => setTitle(e.target.value)} />
      </label>
      {custom && (
        <label className="field"><span>节奏</span>
          <select aria-label="节奏" name="cadence" value={cadence} onChange={e => setCadence(e.target.value)}>
            <option value="none">不重复</option>
            <option value="daily">每日</option>
            <option value="weekly">每周</option>
          </select>
        </label>
      )}
      {weekly && <label className="field">每周次数
        <input name="cadenceTimes" type="number" min={1} max={2147483647} required value={times} onChange={e => setTimes(e.target.value)} />
      </label>}
      {showTarget && <div className="fields">
        <label className="field">目标值
          <input name="targetValue" type="number" inputMode="decimal" min="0" step="any" placeholder="例如 100"
            value={value} onChange={e => setValue(e.target.value)} />
        </label>
        <label className="field">单位
          <input name="targetUnit" placeholder="次、篇、分钟…" value={unit} onChange={e => setUnit(e.target.value)} />
        </label>
      </div>}
      {(showTarget || template === 'milestone') && <label className="field">截止日期
        <input name="dueAt" type="date" value={dueAt} onChange={e => setDueAt(e.target.value)} />
      </label>}
      <label className="field">描述
        <textarea name="description" rows={3} placeholder="这个计划为什么重要？" value={description} onChange={e => setDescription(e.target.value)} />
      </label>
      <FormMessage state={state} />
      <button className="btn primary" disabled={pending}>{pending ? '保存中…' : plan ? '保存修改' : '创建计划'}</button>
    </form>
  );
}
