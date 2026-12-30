import 'server-only';
import { z } from 'zod';
import { ActionError } from './actions/_shared';

export type ActionState = { error?: string; message?: string };

// Keep validation and expected domain failures separate from unexpected runtime
// errors and Next's redirect/notFound signals.
export async function submit<T>(
  fd: FormData, schema: z.ZodType<T>, save: (values: T) => Promise<void>, message?: string,
): Promise<ActionState> {
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? '输入无效' };
  try {
    await save(parsed.data);
    return message ? { message } : {};
  } catch (error) {
    if (error instanceof ActionError) return { error: error.message };
    throw error;
  }
}

const text = z.string().trim();
const optionalText = text.optional().transform(v => v || undefined);
const title = text.min(1, '请填写标题').max(200, '标题不能超过 200 字');
const positive = z.coerce.number({ error: '请输入有效数字' }).positive('数值必须大于零');
const nullable = <T extends z.ZodType>(field: T) => z.union([z.literal('').transform(() => null), field],
  { error: '请填写有效的日期或正数' }).optional();
const date = z.iso.date({ error: '日期无效' }).transform(d => new Date(d + 'T00:00:00'));
const id = text.min(1, '缺少记录编号');
const planId = id;
const cadence = z.enum(['none', 'daily', 'weekly'], { error: '节奏无效' });
const planFields = {
  title, description: text.optional(), cadence: cadence.optional(),
  cadenceTimes: z.coerce.number({ error: '每周次数无效' }).int('每周次数应为整数')
    .min(1, '每周至少一次').max(2147483647, '每周次数过大').optional(),
  targetValue: nullable(positive), targetUnit: nullable(text), dueAt: nullable(date),
};
const template = z.enum(['deadline-quant', 'milestone', 'daily', 'weekly', 'custom'], { error: '模板无效' });
const reflection = { wentWell: text.optional(), blocked: text.optional(), adjustments: text.optional() };
const timestamp = z.iso.datetime({ error: '周期范围无效' }).transform(s => new Date(s));

export const forms = {
  record: z.object({ id }),
  plan: z.object({ ...planFields, template: template.default('custom') })
    .transform(({ template, cadence, ...data }) => ({
      ...data,
      cadence: template === 'custom' ? cadence ?? 'none'
        : template === 'daily' || template === 'weekly' ? template : 'none' as const,
    })),
  editPlan: z.object({ ...planFields, id, title: title.optional() }),
  status: z.object({ id, status: z.enum(['active', 'paused', 'done', 'archived'], { error: '状态无效' }) }),
  task: z.object({
    title, planId, dueAt: nullable(date),
    recurrence: z.enum(['none', 'daily', 'weekly'], { error: '循环类型无效' }).default('none'),
  }),
  taskStatus: z.object({ id, status: z.enum(['todo', 'done']).optional() }),
  checkIn: z.object({
    planId: optionalText, taskId: optionalText, note: text.optional(), mood: optionalText,
    value: nullable(z.coerce.number({ error: '数值无效' })),
  }),
  milestone: z.object({ planId, title, targetDate: date, targetValue: nullable(positive) }),
  editMilestone: z.object({ id, title: title.optional(), targetDate: date.optional(), targetValue: nullable(positive) }),
  milestoneStatus: z.object({ id, status: z.enum(['todo', 'done'], { error: '状态无效' }) }),
  review: z.object({
    ...reflection, planId: optionalText, period: z.enum(['week', 'month', 'quarter', 'custom'], { error: '周期无效' }),
    rangeStart: timestamp, rangeEnd: timestamp,
  }),
  editReview: z.object({ id, ...reflection }),
  settings: z.object({
    dailyCheckHour: z.coerce.number().int('时间应为整数').min(0).max(23).optional(),
    reviewDayOfWeek: z.coerce.number().int('星期应为整数').min(0).max(6).optional(),
  }),
};
