import { prisma } from '../db/prisma.js';

export const TOOL_CREDIT_COSTS = {
  'text-to-image': 3,
  'image-generator': 3,
  'image-to-image': 4,
  inpainting: 5,
  outpainting: 5,
  'face-swap': 5,
  faceswap: 5,
  'background-remover': 1,
  upscaler: 2,
  relight: 3,
  sketch: 3,
  controlnet: 5,
  'text-to-video': 40,
  'image-to-video': 50,
  'video-to-video': 60,
  'video-extend': 40,
  'lip-sync': 25,
  'motion-brush': 45,
  'camera-control': 40,
  'consistent-character': 60,
  'frame-interpolation': 20,
  'text-to-speech': 4,
  'voice-text': 4,
  'voice-clone': 10,
  'voice-changer': 6,
  dub: 10,
  translator: 4,
  'music-generator': 30,
  'background-music': 20,
  lyrics: 10,
  'sound-effects': 10,
  avatar: 30,
  'talking-avatar': 50,
  'avatar-video': 50,
  'ai-influencer': 60,
  'ai-presenter': 60,
  'talking-photo': 30,
  'streaming-avatar': 20,
  'ecommerce-product-ads': 30,
  'jarvis-moderator': 1
};

export function getToolCreditCost(tool, options = {}) {
  const base = TOOL_CREDIT_COSTS[String(tool || '').toLowerCase()] || 5;
  const quantity = Math.max(1, Number(options.quantity || options.count || 1));
  return base * quantity;
}

function insufficientCredits(required, available) {
  return Object.assign(new Error('Creditos insuficientes.'), {
    statusCode: 402,
    code: 'insufficient_credits',
    details: { required, available }
  });
}

async function ensureWallet(tx, userId) {
  const existing = await tx.userCredits.findUnique({ where: { userId } });
  if (existing) return existing;

  const user = await tx.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw Object.assign(new Error('Usuario nao encontrado.'), { statusCode: 401 });
  }

  return tx.userCredits.create({
    data: {
      userId,
      balance: Math.max(0, Number(user.credits || 0)),
      reserved: 0,
      lifetimeEarned: Math.max(0, Number(user.credits || 0)),
      lifetimeSpent: 0
    }
  });
}

async function writeLedger(tx, { userId, amount, balance, reason, tool = null, jobId = null, metadata = {} }) {
  return tx.creditLedger.create({
    data: { userId, amount, balance, reason, tool, jobId, metadata }
  });
}

export async function getCreditAccount(userId) {
  return prisma.$transaction(async (tx) => {
    const wallet = await ensureWallet(tx, userId);
    return {
      balance: wallet.balance,
      reserved: wallet.reserved,
      available: wallet.balance - wallet.reserved,
      lifetimeEarned: wallet.lifetimeEarned,
      lifetimeSpent: wallet.lifetimeSpent
    };
  });
}

export async function addCredits({ userId, amount, reason = 'manual_topup', metadata = {}, provider = 'internal' }) {
  const value = Math.max(1, Number(amount || 0));

  return prisma.$transaction(async (tx) => {
    const wallet = await ensureWallet(tx, userId);
    const updatedWallet = await tx.userCredits.update({
      where: { userId },
      data: {
        balance: { increment: value },
        lifetimeEarned: { increment: value }
      }
    });
    const user = await tx.user.update({
      where: { id: userId },
      data: { credits: updatedWallet.balance }
    });
    const ledger = await writeLedger(tx, {
      userId,
      amount: value,
      balance: updatedWallet.balance,
      reason,
      metadata: { ...metadata, provider }
    });

    return { user, wallet: updatedWallet, ledger };
  });
}

export async function reserveCredits({ userId, tool, amount, reason = 'job_reserved', jobId = null, metadata = {} }) {
  if (!userId) {
    throw Object.assign(new Error('Login necessario para usar IA com creditos.'), {
      statusCode: 401,
      code: 'auth_required'
    });
  }

  const cost = Math.max(1, Number(amount || getToolCreditCost(tool, metadata)));

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId } });
    if (!user) throw Object.assign(new Error('Usuario nao encontrado.'), { statusCode: 401 });
    if (user.plan === 'enterprise') {
      const ledger = await writeLedger(tx, {
        userId,
        amount: 0,
        balance: user.credits,
        reason: `${reason}_enterprise`,
        tool,
        jobId,
        metadata: { ...metadata, cost }
      });
      return { user, ledger, cost, balance: user.credits, reserved: false };
    }

    const wallet = await ensureWallet(tx, userId);
    const available = wallet.balance - wallet.reserved;
    if (available < cost) throw insufficientCredits(cost, available);

    const updatedWallet = await tx.userCredits.update({
      where: { userId },
      data: { reserved: { increment: cost } }
    });
    const ledger = await writeLedger(tx, {
      userId,
      amount: 0,
      balance: updatedWallet.balance,
      reason,
      tool,
      jobId,
      metadata: { ...metadata, cost, reserved: cost }
    });

    return { user, wallet: updatedWallet, ledger, cost, balance: updatedWallet.balance, reserved: true };
  });
}

export async function confirmReservedCredits({ userId, amount, tool, reason = 'job_charged', jobId = null, metadata = {} }) {
  const cost = Math.max(1, Number(amount || getToolCreditCost(tool, metadata)));

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId } });
    if (user?.plan === 'enterprise') {
      return { user, cost, balance: user.credits, skipped: true };
    }

    const wallet = await ensureWallet(tx, userId);
    const reservedDebit = Math.min(wallet.reserved, cost);
    const updatedWallet = await tx.userCredits.update({
      where: { userId },
      data: {
        balance: { decrement: cost },
        reserved: { decrement: reservedDebit },
        lifetimeSpent: { increment: cost }
      }
    });
    const userUpdate = await tx.user.update({ where: { id: userId }, data: { credits: updatedWallet.balance } });
    const ledger = await writeLedger(tx, {
      userId,
      amount: -cost,
      balance: updatedWallet.balance,
      reason,
      tool,
      jobId,
      metadata: { ...metadata, confirmed: true }
    });

    return { user: userUpdate, wallet: updatedWallet, ledger, cost, balance: updatedWallet.balance };
  });
}

export async function refundReservedCredits({ userId, amount, tool, reason = 'job_refunded', jobId = null, metadata = {} }) {
  const cost = Math.max(1, Number(amount || getToolCreditCost(tool, metadata)));

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId } });
    if (user?.plan === 'enterprise') return { user, skipped: true };

    const wallet = await ensureWallet(tx, userId);
    const reservedRefund = Math.min(wallet.reserved, cost);
    const updatedWallet = await tx.userCredits.update({
      where: { userId },
      data: { reserved: { decrement: reservedRefund } }
    });
    const ledger = await writeLedger(tx, {
      userId,
      amount: 0,
      balance: updatedWallet.balance,
      reason,
      tool,
      jobId,
      metadata: { ...metadata, released: reservedRefund }
    });

    return { user, wallet: updatedWallet, ledger, cost, balance: updatedWallet.balance };
  });
}

export async function debitCredits({ userId, tool, amount, reason = 'job_created', jobId = null, metadata = {} }) {
  const reservation = await reserveCredits({ userId, tool, amount, reason: `${reason}_reserved`, jobId, metadata });
  if (!reservation.reserved) return reservation;
  const confirmation = await confirmReservedCredits({ userId, tool, amount: reservation.cost, reason, jobId, metadata });
  return { ...confirmation, reservation };
}