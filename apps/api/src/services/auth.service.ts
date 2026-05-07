import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema, socialAuthIntentSchema } from '@clinicops/shared';
import { prisma } from '../db/prisma.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/api-error.js';
import { renderEmailTemplate } from './email-template.service.js';

type JwtPayload = { sub: string; email: string; role: Role; clinicIds: string[] };

async function publicUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      clinicMembers: { select: { clinicId: true, role: true, clinic: { select: { name: true, slug: true } } } }
    }
  });
  if (!user) throw new ApiError(404, 'User not found', 'USER_NOT_FOUND');
  return user;
}

function signAccessToken(payload: JwtPayload) {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, { expiresIn: env.JWT_ACCESS_EXPIRES_IN });
}

function signRefreshToken(payload: JwtPayload) {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, { expiresIn: env.JWT_REFRESH_EXPIRES_IN });
}

export async function register(input: unknown) {
  const data = registerSchema.parse(input);
  const exists = await prisma.user.findUnique({ where: { email: data.email } });
  if (exists) throw new ApiError(409, 'Email is already registered', 'EMAIL_TAKEN');

  const user = await prisma.user.create({
    data: { name: data.name, email: data.email, phone: data.phone, role: data.role, passwordHash: await bcrypt.hash(data.password, 12) }
  });
  if (data.role === 'PATIENT') {
    await prisma.patientProfile.create({ data: { userId: user.id } });
  }
  const currentUser = await publicUser(user.id);
  const clinicIds = currentUser.clinicMembers.map((member) => member.clinicId);
  const payload = { sub: user.id, email: user.email, role: user.role, clinicIds };
  return { user: currentUser, accessToken: signAccessToken(payload), refreshToken: signRefreshToken(payload) };
}

export async function login(input: unknown) {
  const data = loginSchema.parse(input);
  const user = await prisma.user.findUnique({ where: { email: data.email }, include: { clinicMembers: true } });
  if (!user || !user.isActive) throw new ApiError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  const valid = await bcrypt.compare(data.password, user.passwordHash);
  if (!valid) throw new ApiError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  const clinicIds = user.clinicMembers.map((member) => member.clinicId);
  const payload = { sub: user.id, email: user.email, role: user.role, clinicIds };
  return { user: await publicUser(user.id), accessToken: signAccessToken(payload), refreshToken: signRefreshToken(payload) };
}

export async function me(userId: string) {
  return publicUser(userId);
}

export function verifyAccessToken(token: string): JwtPayload {
  try {
    return jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtPayload;
  } catch {
    throw new ApiError(401, 'Authentication token is invalid or expired', 'INVALID_TOKEN');
  }
}


function hashResetToken(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function requestPasswordReset(input: unknown) {
  const data = forgotPasswordSchema.parse(input);
  const user = await prisma.user.findUnique({ where: { email: data.email } });
  if (!user || !user.isActive) {
    return { message: 'If an account exists, password reset instructions have been prepared.' };
  }
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 1000 * 60 * 30);
  await prisma.passwordResetToken.create({
    data: { userId: user.id, tokenHash: hashResetToken(token), expiresAt }
  });
  const resetUrl = `http://localhost:3000/reset-password?token=${token}`;
  const email = renderEmailTemplate('password-reset', { name: user.name, resetUrl, expiresIn: '30 minutes' });
  return {
    message: 'If an account exists, password reset instructions have been prepared.',
    delivery: env.NODE_ENV === 'production' ? 'email-provider' : 'local-preview',
    resetUrl: env.NODE_ENV === 'production' ? undefined : resetUrl,
    emailPreview: env.NODE_ENV === 'production' ? undefined : email
  };
}

export async function resetPassword(input: unknown) {
  const data = resetPasswordSchema.parse(input);
  const tokenHash = hashResetToken(data.token);
  const resetToken = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });
  if (!resetToken || resetToken.usedAt || resetToken.expiresAt < new Date()) {
    throw new ApiError(400, 'Password reset link is invalid or expired', 'INVALID_RESET_TOKEN');
  }
  await prisma.$transaction([
    prisma.user.update({ where: { id: resetToken.userId }, data: { passwordHash: await bcrypt.hash(data.password, 12) } }),
    prisma.passwordResetToken.update({ where: { id: resetToken.id }, data: { usedAt: new Date() } })
  ]);
  return { message: 'Password reset completed. You can now sign in with your new password.' };
}

export async function socialAuthIntent(input: unknown) {
  const data = socialAuthIntentSchema.parse(input);
  const configured = Boolean(process.env[`SOCIAL_${data.provider.toUpperCase()}_CLIENT_ID`] && process.env[`SOCIAL_${data.provider.toUpperCase()}_CLIENT_SECRET`]);
  return {
    provider: data.provider,
    configured,
    authUrl: configured ? `/api/v1/auth/social/${data.provider}/callback` : undefined,
    message: configured
      ? `Continue with ${data.provider}.`
      : `${data.provider} social login is ready in the UI, but provider credentials are not configured in this local environment.`
  };
}
