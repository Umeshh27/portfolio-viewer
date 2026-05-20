import { z } from 'zod';
import { router, publicProcedure } from '../trpc';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import { TRPCError } from '@trpc/server';

export const userRouter = router({
  register: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        password: z.string().min(6),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const existingUser = await ctx.prisma.user.findUnique({
        where: { email: input.email },
      });

      if (existingUser) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'A user with this email already exists.',
        });
      }

      const hashedPassword = bcrypt.hashSync(input.password, 10);
      const user = await ctx.prisma.user.create({
        data: {
          email: input.email,
          password: hashedPassword,
        },
      });

      return {
        id: user.id,
        email: user.email,
      };
    }),

  login: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        password: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: input.email },
      });

      if (!user) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Invalid email or password.',
        });
      }

      const passwordMatch = bcrypt.compareSync(input.password, user.password);
      if (!passwordMatch) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Invalid email or password.',
        });
      }

      const jwtSecret = process.env.JWT_SECRET || 'development-secret-jwt-key';
      const token = jwt.sign({ userId: user.id }, jwtSecret, {
        expiresIn: '7d',
      });

      return {
        token,
      };
    }),
});
