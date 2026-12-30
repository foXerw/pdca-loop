'use client';

import { useActionState } from 'react';
import { createReviewAction } from '@/app/actions';
import { FormMessage } from '@/app/ui/FormMessage';
import { ReflectionFields } from '../ReflectionFields';
import type { ReviewPeriod } from '@/lib/rules/review';

export function ReviewForm({ period, planId, rangeStart, rangeEnd }: {
  period: ReviewPeriod; planId?: string; rangeStart: string; rangeEnd: string;
}) {
  const [state, action, pending] = useActionState(createReviewAction, {});
  return (
    <form action={action} className="panel stack">
      <input type="hidden" name="period" value={period} />
      <input type="hidden" name="planId" value={planId ?? ''} />
      <input type="hidden" name="rangeStart" value={rangeStart} />
      <input type="hidden" name="rangeEnd" value={rangeEnd} />
      <ReflectionFields />
      <FormMessage state={state} />
      <button disabled={pending} className="btn primary">{pending ? '保存中…' : '保存回顾'}</button>
    </form>
  );
}
