import { Router } from "express";
import { prisma } from "../db";
import { requireAuth } from "../mw/auth";
export const planogramRouter = Router();
planogramRouter.get("/", requireAuth(), async (req, res) => {
  const { storeId, category } = req.query as any;
  const where: any = { };
  if (storeId) where.storeId = String(storeId);
  if (category) where.category = String(category);
  const list = await prisma.planogram.findMany({ where, orderBy: { createdAt: "desc" } });
  res.json(list);
});
planogramRouter.post("/", requireAuth(["ADMIN","SUPERVISOR"]), async (req, res) => {
  const pl = await prisma.planogram.create({ data: req.body });
  res.json(pl);
});
