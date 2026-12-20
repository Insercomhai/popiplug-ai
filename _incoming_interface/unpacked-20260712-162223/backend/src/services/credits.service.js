import { prisma } from '../db/prisma.js';

export const TOOL_CREDIT_COSTS = {
  'image-to-video': 8,
  'text-to-video': 4,
  'video-to-video': 10,
  'video-translation': 12,
  faceswap: 4,
  'face-swap': 4,
  'talking-photo': 10,
  'talking-avatar': 10,
  'avatar-video': 10,
  'streaming-avatar': 1,
  'image-generator': 8,
  'text-to-image': 8,
  'image-to-image': 8,
  'background-change': 4,
  'image-upscaler': 4,
  'ai-video-editor': 10,
  'voice-text': 2,
  'text-to-speech': 2,
  'voice-clone': 10,
  'voice-changer': 4,
  'ecommerce-product-ads': 30,
  'jarvis-moderator': 1
};

export function getToolCreditCost(tool, options = {}) {
  const base = TOOL_CREDIT_COSTS[String(tool || '').toLowerCase()] || 5;
  const quantity = Math.max(1, Number(options.quantity || options.count || 1));
  return base * quantity;
}

export async function debitCredits({ userId, tool, amount, reason = 'job_created', jobId = null, metadata = {} }) {
  if (!userId) {
    return { skipped: true, reason: 'anonymous_user' };
  }

  const cost = Math.max(1, Number(amount || getToolCreditCost(tool, metadata)));

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId } });
    if (!user) {
      const error = new Error('Usuario nao encontrado.');
      error.statusCode = 401;
      throw error;
    }

    if (user.plan !== 'enterprise' && user.credits < cost) {
      const error = new Error('Creditos insuficientes.');
      error.statusCode = 402;
      error.details = { required: cost, available: user.credits };
      throw error;
    }

    const nextBalance = user.plan === 'enterprise' ? user.credits : user.credits - cost;
    const updated = user.plan === 'enterprise'
      ? user
      : await tx.user.update({ where: { id: user.id }, data: { credits: nextBalance } });

    const ledger = await tx.creditLedger.create({
      data: {
        userId: user.id,
        amount: -cost,
        balance: nextBalance,
        reason,
        tool,
        jobId,
        metadata
      }
    });

    return { user: updated, ledger, cost, balance: nextBalance };
  });
}

export async function addCredits({ userId, amount, reason = 'manual_topup', metadata = {} }) {
  const value = Math.max(1, Number(amount || 0));

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: userId },
      data: { credits: { increment: value } }
    });

    const ledger = await tx.creditLedger.create({
      data: {
        userId,
        amount: value,
        balance: user.credits,
        reason,
        metadata
      }
    });

    return { user, ledger };
  });
}
