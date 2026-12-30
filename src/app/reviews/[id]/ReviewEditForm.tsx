'use client';

import { useActionState } from 'react';
import { updateReviewAction, deleteReviewAction } from '@/app/actions';
import { FormMessage } from '@/app/ui/FormMessage';
import { ReflectionFields, type Reflection } from '../ReflectionFields';

export function ReviewEditForm({ id, ...values }: Reflection & { id: string }) {
  const [state, update, pending] = useActionState(updateReviewAction, {});
  const [result, remove, deleting] = useActionState(deleteReviewAction, {});
  return (
    <section className="panel stack">
      <form action={update} className="stack">
        <input type="hidden" name="id" value={id} />
        <ReflectionFields values={values} />
        <FormMessage state={state} />
        <button disabled={pending} className="btn primary">{pending ? '保存中…' : '保存修改'}</button>
      </form>
      <form action={remove} onSubmit={e => { if (!confirm('确定删除这篇回顾？此操作无法撤销。')) e.preventDefault(); }}>
        <input type="hidden" name="id" value={id} />
        <button disabled={deleting} className="danger">删除回顾</button>
        <FormMessage state={result} />
      </form>
    </section>
  );
}
