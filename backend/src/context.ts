import { inferAsyncReturnType } from '@trpc/server';
import * as trpcExpress from '@trpc/server/adapters/express';
import { PrismaClient } from '@prisma/client';
import * as jwt from 'jsonwebtoken';

const prisma = new PrismaClient();

export async function createContext({
  req,
  res,
}: trpcExpress.CreateExpressContextOptions) {
  let session: { userId: string } | null = null;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    try {
      const jwtSecret = process.env.JWT_SECRET || 'development-secret-jwt-key';
      const decoded = jwt.verify(token, jwtSecret) as { userId: string };
      if (decoded && decoded.userId) {
        session = { userId: decoded.userId };
      }
    } catch (err) {
      // Just warn and let session be null. The middleware will enforce authorization
      console.log('JWT verification failed:', err instanceof Error ? err.message : String(err));
    }
  }

  return {
    prisma,
    session,
  };
}

export type Context = inferAsyncReturnType<typeof createContext>;
