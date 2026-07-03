import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../utils/prisma';
import config from '../config';
import { sendSuccess, sendError } from '../utils/response';
import { hashPassword, comparePassword } from '../utils/helpers';
import { AuthRequest } from '../middlewares/auth';

// Helper to generate both access and refresh tokens
function generateTokens(user: { id: string; email: string; role: string }) {
  const accessToken = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn as any }
  );

  const refreshToken = jwt.sign(
    { id: user.id },
    config.jwt.refreshSecret,
    { expiresIn: config.jwt.refreshExpiresIn as any }
  );

  return { accessToken, refreshToken };
}

// POST /api/auth/register
// Creates a new user account with hashed password
export async function register(req: Request, res: Response) {
  try {
    const { email, password, name, phone, role } = req.body;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return sendError(res, 'An account with this email already exists', 400);
    }

    const hashedPassword = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        phone,
        role,
        // Automatically create patient profile if role is PATIENT
        ...(role === 'PATIENT' ? { patient: { create: {} } } : {}),
      },
      select: { id: true, email: true, name: true, role: true, phone: true },
    });

    const tokens = generateTokens(user);

    // Store refresh token in database
    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: tokens.refreshToken },
    });

    sendSuccess(res, { user, ...tokens }, 'Account created successfully', 201);
  } catch (error) {
    console.error('Registration error:', error);
    sendError(res, 'Could not create account. Please try again.', 500);
  }
}

// POST /api/auth/login
// Authenticates user with email and password
export async function login(req: Request, res: Response) {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return sendError(res, 'Invalid email or password', 401);
    }

    const isValid = await comparePassword(password, user.password);
    if (!isValid) {
      return sendError(res, 'Invalid email or password', 401);
    }

    const tokens = generateTokens({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: tokens.refreshToken },
    });

    const userData = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      phone: user.phone,
    };

    sendSuccess(res, { user: userData, ...tokens }, 'Login successful');
  } catch (error) {
    console.error('Login error:', error);
    sendError(res, 'Login failed. Please try again.', 500);
  }
}

// POST /api/auth/refresh
// Issues new access/refresh token pair using a valid refresh token
export async function refreshToken(req: Request, res: Response) {
  try {
    const { refreshToken: token } = req.body;

    if (!token) {
      return sendError(res, 'Refresh token is required', 400);
    }

    const decoded = jwt.verify(token, config.jwt.refreshSecret) as any;

    const user = await prisma.user.findUnique({ where: { id: decoded.id } });
    if (!user || user.refreshToken !== token) {
      return sendError(res, 'Invalid refresh token', 401);
    }

    const tokens = generateTokens({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: tokens.refreshToken },
    });

    sendSuccess(res, tokens, 'Token refreshed successfully');
  } catch (error) {
    sendError(res, 'Invalid or expired refresh token', 401);
  }
}

// GET /api/auth/profile
// Returns the authenticated user's profile
export async function getProfile(req: AuthRequest, res: Response) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        phone: true,
        isVerified: true,
        patient: true,
        doctor: {
          include: { specialization: true },
        },
      },
    });

    if (!user) {
      return sendError(res, 'User not found', 404);
    }

    sendSuccess(res, user);
  } catch (error) {
    sendError(res, 'Failed to fetch profile', 500);
  }
}

// PUT /api/auth/profile
// Updates the authenticated user's basic info
export async function updateProfile(req: AuthRequest, res: Response) {
  try {
    const { name, phone } = req.body;

    const user = await prisma.user.update({
      where: { id: req.user!.id },
      data: { name, phone },
      select: { id: true, email: true, name: true, role: true, phone: true },
    });

    sendSuccess(res, user, 'Profile updated successfully');
  } catch (error) {
    sendError(res, 'Failed to update profile', 500);
  }
}

// POST /api/auth/logout
// Clears the refresh token from database
export async function logout(req: AuthRequest, res: Response) {
  try {
    await prisma.user.update({
      where: { id: req.user!.id },
      data: { refreshToken: null },
    });

    sendSuccess(res, null, 'Logged out successfully');
  } catch (error) {
    sendError(res, 'Logout failed', 500);
  }
}
