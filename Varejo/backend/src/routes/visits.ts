import { Router } from "express";
import { prisma } from "../db";
import { requireAuth } from "../mw/auth";
export const visitRouter = Router();

visitRouter.post("/", requireAuth(["PROMOTOR","SUPERVISOR"]), async (req, res) => {
  const user = (req as any).user;
  const { storeId, lat, lng } = req.body;
  const visit = await prisma.visit.create({
    data: { promoterId: user.id, storeId, checkinLat: lat, checkinLng: lng }
  });
  res.json(visit);
});

visitRouter.get("/", requireAuth(), async (req, res) => {
  const { storeId, promoterId } = req.query as any;
  const where: any = {};
  if (storeId) where.storeId = String(storeId);
  if (promoterId) where.promoterId = String(promoterId);
  const visits = await prisma.visit.findMany({ where, orderBy: { checkinAt: "desc" } });
  res.json(visits);
});
