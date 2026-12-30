'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { forms, submit, type ActionState } from '@/lib/server/forms';
import { createPlan, updatePlan, setPlanStatus } from '@/lib/server/actions/plan';
import { createTask, completeTask } from '@/lib/server/actions/task';
import { createCheckIn } from '@/lib/server/actions/checkin';
import {
  createMilestone, updateMilestone, setMilestoneStatus, deleteMilestone,
} from '@/lib/server/actions/milestone';
import { createReview, updateReview, deleteReview } from '@/lib/server/actions/review';
import { markNotificationRead, markAllNotificationsRead } from '@/lib/server/actions/notification';
import { updateUserSettings } from '@/lib/server/actions/settings';
import {
  savePushSubscription, removePushSubscription, dispatchPush, type PushSubscriptionInput,
} from '@/lib/server/actions/push';
import { getCurrentUserId } from '@/lib/server/context';

function revalidatePlan(id: string) {
  revalidatePath('/');
  revalidatePath('/plans');
  revalidatePath(`/plans/${id}`);
}

export async function createPlanAction(_: ActionState, fd: FormData) {
  return submit(fd, forms.plan, async data => {
    const plan = await createPlan(data);
    revalidatePlan(plan.id);
    redirect(`/plans/${plan.id}`);
  });
}

export async function updatePlanAction(_: ActionState, fd: FormData) {
  return submit(fd, forms.editPlan, async ({ id, ...patch }) => {
    await updatePlan(id, patch);
    revalidatePlan(id);
  }, '计划已更新');
}

export async function setPlanStatusAction(_: ActionState, fd: FormData) {
  return submit(fd, forms.status, async ({ id, status }) => {
    await setPlanStatus(id, status);
    revalidatePlan(id);
  });
}

export async function createTaskAction(_: ActionState, fd: FormData) {
  return submit(fd, forms.task, async data => {
    await createTask({ ...data, dueAt: data.dueAt ?? undefined });
    revalidatePlan(data.planId);
  }, '任务已添加');
}

export async function toggleTaskAction(_: ActionState, fd: FormData) {
  return submit(fd, forms.taskStatus, async ({ id, status }) => {
    const task = await completeTask(id, new Date(), status);
    revalidatePlan(task.planId);
  });
}

export async function createCheckInAction(_: ActionState, fd: FormData) {
  return submit(fd, forms.checkIn, async data => {
    const entry = await createCheckIn({ ...data, value: data.value ?? undefined });
    if (entry.planId) revalidatePlan(entry.planId);
  }, '已记录本次打卡');
}

export async function createMilestoneAction(_: ActionState, fd: FormData) {
  return submit(fd, forms.milestone, async data => {
    await createMilestone(data);
    revalidatePlan(data.planId);
  });
}

export async function updateMilestoneAction(_: ActionState, fd: FormData) {
  return submit(fd, forms.editMilestone, async ({ id, ...patch }) => {
    revalidatePlan((await updateMilestone(id, patch)).planId);
  });
}

export async function setMilestoneStatusAction(_: ActionState, fd: FormData) {
  return submit(fd, forms.milestoneStatus, async ({ id, status }) => {
    revalidatePlan((await setMilestoneStatus(id, status)).planId);
  });
}

export async function deleteMilestoneAction(_: ActionState, fd: FormData) {
  return submit(fd, forms.record, async ({ id }) => {
    revalidatePlan((await deleteMilestone(id)).planId);
  });
}

export async function createReviewAction(_: ActionState, fd: FormData) {
  return submit(fd, forms.review, async data => {
    const review = await createReview(data);
    revalidatePath('/');
    revalidatePath('/reviews');
    redirect(`/reviews/${review.id}`);
  });
}

export async function updateReviewAction(_: ActionState, fd: FormData) {
  return submit(fd, forms.editReview, async ({ id, ...patch }) => {
    await updateReview(id, patch);
    revalidatePath(`/reviews/${id}`);
    revalidatePath('/reviews');
  }, '回顾已保存');
}

export async function deleteReviewAction(_: ActionState, fd: FormData) {
  return submit(fd, forms.record, async ({ id }) => {
    await deleteReview(id);
    revalidatePath('/reviews');
    revalidatePath('/');
    redirect('/reviews');
  });
}

export async function markNotificationReadAction(_: ActionState, fd: FormData) {
  return submit(fd, forms.record, async ({ id }) => {
    await markNotificationRead(id);
    revalidatePath('/', 'layout');
  });
}

export async function markAllNotificationsReadAction(_: ActionState, _fd: FormData) {
  await markAllNotificationsRead();
  revalidatePath('/', 'layout');
  return {};
}

export async function updateSettingsAction(_: ActionState, fd: FormData) {
  return submit(fd, forms.settings, async data => {
    await updateUserSettings(data);
    revalidatePath('/settings');
    revalidatePath('/');
  }, '提醒设置已保存');
}

export async function subscribePushAction(sub: PushSubscriptionInput) {
  await savePushSubscription(sub);
  return { success: true };
}

export async function unsubscribePushAction(endpoint: string) {
  await removePushSubscription(endpoint);
  return { success: true };
}

export async function sendTestPushAction() {
  const userId = await getCurrentUserId();
  const { sent } = await dispatchPush(userId, {
    title: '测试通知', body: 'PDCA Loop 推送已启用', href: '/',
  });
  return { sent };
}
