import type { ActionState } from '@/lib/server/forms';

export function FormMessage({ state }: { state: ActionState }) {
  if (state.error) return <p role="alert" className="error">{state.error}</p>;
  if (state.message) return <p role="status" className="success">{state.message}</p>;
  return null;
}
