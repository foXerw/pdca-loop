'use client';

import { useActionState } from 'react';
import { markNotificationReadAction } from '@/app/actions';

export function MarkReadButton({ id }: { id: string }) {
  const [, formAction, pending] = useActionState(
    markNotificationReadAction,
    {},
  );
  return (
    <form action={formAction}>
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        className="text-link"
      >
        标记已读
      </button>
    </form>
  );
}
