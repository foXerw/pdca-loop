import Link from 'next/link';
import { PlanForm } from './PlanForm';

export const metadata = { title: '新建计划' };

export default async function NewPlanPage({ searchParams }: { searchParams: Promise<{ template?: string }> }) {
  const { template } = await searchParams;
  return (
    <main className="shell narrow">
      <Link className="back" href="/plans">← 全部计划</Link>
      <h1>新建计划</h1>
      <section className="panel mt-5"><PlanForm initialTemplate={template} /></section>
    </main>
  );
}
