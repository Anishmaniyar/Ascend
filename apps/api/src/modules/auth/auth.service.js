import AppError from "../../utils/AppError.js";
import * as authRepository from "./auth.repository.js";
import { findRoleByName } from "../authorization/permission.repository.js";
import bcrypt from "bcrypt";
import {
  generateAccessToken,
  generateRefreshToken,
  hashRefreshToken,
} from "./token.service.js";

const SALT_ROUNDS = 12;

const normalizeEmail = (email) => email.trim().toLowerCase();

const buildHandleBase = (email, fallbackName) => {
  const raw = (email?.split("@")[0] || fallbackName || "user")
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "_")
    .slice(0, 20);
  return raw || "user";
};

const generateUniqueHandle = async (email, fallbackName) => {
  const base = buildHandleBase(email, fallbackName);
  let candidate = base;

  for (let attempt = 0; attempt < 10; attempt++) {
    const taken = await authRepository.findProfileByHandle(candidate);
    if (!taken) return candidate;
    candidate = `${base}${attempt + 1}`.slice(0, 50);
  }

  return `${base}${Date.now().toString(36)}`.slice(0, 50);
};

const ensureProfileForUser = async (user, { name, email }) => {
  const existing = await authRepository.findProfileByUserId(user.id);
  if (existing) return existing;

  return await authRepository.createProfile({
    userId: user.id,
    displayName: name || user.name,
    avatarUrl: user.avatar || undefined,
    handle: await generateUniqueHandle(email || user.email, name || user.name),
  });
};

const toSafeUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  avatar: user.avatar,
});

export const registerUser = async ({ name, email, password }) => {
  const normalizedEmail = normalizeEmail(email);

  const existing = await authRepository.findUserByEmail(normalizedEmail);
  if (existing) {
    throw new AppError("An account with this email already exists", 409);
  }

  const userRole = await findRoleByName("USER");
  if (!userRole) {
    throw new AppError("Authorization is not seeded", 500);
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const newUser = await authRepository.createUser({
    name,
    email: normalizedEmail,
    roleId: userRole.id,
    passwordHash,
  });

  await ensureProfileForUser(newUser, { name, email: normalizedEmail });

  return {
    user: toSafeUser(newUser),
  };
};

export const loginUser = async ({ email, password }) => {
  const normalizedEmail = normalizeEmail(email);

  const user = await authRepository.findUserByEmail(normalizedEmail);

  if (!user || !user.passwordHash) {
    throw new AppError("Invalid email or password", 401);
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw new AppError("Invalid email or password", 401);
  }

  await ensureProfileForUser(user, { name: user.name, email: user.email });

  const refresh = generateRefreshToken();
  await authRepository.createAuthSession({
    userId: user.id,
    refreshTokenHash: refresh.tokenHash,
    expiresAt: refresh.expiresAt,
  });

  const accessToken = generateAccessToken(user);

  return {
    user: toSafeUser(user),
    accessToken,
    refreshToken: refresh.token,
    refreshExpiresAt: refresh.expiresAt,
  };
};

const getActiveSessionOrThrow = async (refreshToken) => {
  if (!refreshToken) {
    throw new AppError("Refresh token is missing", 401);
  }

  const session = await authRepository.findAuthSessionByTokenHash(
    hashRefreshToken(refreshToken),
  );

  if (!session) {
    throw new AppError("Session expired or token is invalid", 401);
  }

  if (session.revokedAt) {
    await authRepository.revokeAllAuthSessionsByUserId(session.userId);
    throw new AppError("Session expired or token is invalid", 401);
  }

  if (session.expiresAt < new Date()) {
    throw new AppError("Session expired or token is invalid", 401);
  }

  return session;
};

export const refreshSession = async (refreshToken) => {
  const session = await getActiveSessionOrThrow(refreshToken);

  const revoked = await authRepository.revokeAuthSessionIfActive(session.id);
  if (revoked.count === 0) {
    await authRepository.revokeAllAuthSessionsByUserId(session.userId);
    throw new AppError("Session expired or token is invalid", 401);
  }

  const refresh = generateRefreshToken();
  await authRepository.createAuthSession({
    userId: session.userId,
    refreshTokenHash: refresh.tokenHash,
    expiresAt: refresh.expiresAt,
  });

  const accessToken = generateAccessToken(session.user);

  return {
    accessToken,
    refreshToken: refresh.token,
    refreshExpiresAt: refresh.expiresAt,
  };
};

export const logoutSession = async (refreshToken) => {
  if (!refreshToken) return;

  const session = await authRepository.findAuthSessionByTokenHash(
    hashRefreshToken(refreshToken),
  );

  if (session && !session.revokedAt) {
    await authRepository.revokeAuthSession(session.id);
  }
};

export const getCurrentUser = async (userId) => {
  const response = await authRepository.findUserById(userId);

  if (!response) {
    throw new AppError("User not found", 404);
  }

  return {
    user: {
      id: response.id,
      name: response.name,
      email: response.email,
      avatar: response.avatar,
    },
  };
};