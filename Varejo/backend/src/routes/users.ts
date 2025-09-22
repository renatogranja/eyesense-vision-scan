import { Router } from "express";
import { prisma } from "../db";
import { requireAuth } from "../mw/auth";

export const userRouter = Router();
userRouter.get("/me", requireAuth(), async (req, res) => {
  const me = (req as any).user;
  const user = await prisma.user.findUnique({ where: { id: me.id }, select: { id: true, name: true, role: true, email: true } });
  res.json(user);
});
