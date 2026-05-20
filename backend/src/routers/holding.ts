import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { TRPCError } from '@trpc/server';

export const holdingRouter = router({
  list: protectedProcedure
    .query(async ({ ctx }) => {
      const holdings = await ctx.prisma.holding.findMany({
        where: { userId: ctx.session.userId },
        select: {
          id: true,
          ticker: true,
          shareCount: true,
          purchasePrice: true,
        },
      });
      return holdings;
    }),

  add: protectedProcedure
    .input(
      z.object({
        ticker: z.string().toUpperCase().min(1),
        shareCount: z.number().positive(),
        purchasePrice: z.number().positive(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const holding = await ctx.prisma.holding.create({
        data: {
          ticker: input.ticker,
          shareCount: input.shareCount,
          purchasePrice: input.purchasePrice,
          userId: ctx.session.userId,
        },
      });
      return {
        id: holding.id,
        ticker: holding.ticker,
        shareCount: holding.shareCount,
        purchasePrice: holding.purchasePrice,
      };
    }),

  remove: protectedProcedure
    .input(
      z.object({
        id: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // First, confirm the holding belongs to this user to prevent IDOR attacks.
      const existingHolding = await ctx.prisma.holding.findFirst({
        where: {
          id: input.id,
          userId: ctx.session.userId,
        },
      });

      if (!existingHolding) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Holding not found or does not belong to you.',
        });
      }

      await ctx.prisma.holding.delete({
        where: { id: input.id },
      });

      return { success: true };
    }),
});
