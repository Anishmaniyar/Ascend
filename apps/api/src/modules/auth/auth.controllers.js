import asyncHandler from "../../utils/asyncHandler.js";
import * as authService from "./auth.service.js";
import { getRefreshLifetimeMs } from "./token.service.js";
import { env } from "../../config/env.js";
import { logger } from "../../shared/logger/logger.js";

const REFRESH_COOKIE_NAME = "refresh_token";

const baseCookieOptions = () => ({
  httpOnly: true,
  secure: env.nodeEnv === "production",
  sameSite: "lax",
  path: "/",
});

const setRefreshCookie = (res, refreshToken) => {
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    ...baseCookieOptions(),
    maxAge: getRefreshLifetimeMs(),
  });
};

const clearRefreshCookie = (res) => {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    ...baseCookieOptions(),
  });
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const result = await authService.registerUser({ name, email, password });

  logger.info(
    {
      event: "auth.register.success",
      requestId: res.locals?.requestId,
      userId: result.user.id,
    },
    "REGISTER SUCCESS",
  );

  return res.status(201).json({
    success: true,
    message: "Account created successfully",
    data: result,
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const result = await authService.loginUser({ email, password });

  setRefreshCookie(res, result.refreshToken);

  logger.info(
    {
      event: "auth.login.success",
      requestId: res.locals?.requestId,
      userId: result.user.id,
    },
    "LOGIN SUCCESS",
  );

  return res.status(200).json({
    success: true,
    message: "Logged in successfully",
    data: {
      user: result.user,
      accessToken: result.accessToken,
    },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

  const result = await authService.refreshSession(refreshToken);

  setRefreshCookie(res, result.refreshToken);

  return res.status(200).json({
    success: true,
    message: "Tokens refreshed successfully",
    data: { accessToken: result.accessToken },
  });
});

export const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

  await authService.logoutSession(refreshToken);

  clearRefreshCookie(res);

  logger.info(
    {
      event: "auth.session.revoked",
      requestId: res.locals?.requestId,
      userId: req.user?.id,
      sessionFound: Boolean(refreshToken),
    },
    "SESSION REVOKED",
  );

  return res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const response = await authService.getCurrentUser(userId);

  return res.status(200).json({
    success: true,
    message: "User fetched successfully",
    data: response,
  });
});