import { Router } from "express";
import { prisma } from "../db";
import { requireAuth } from "../mw/auth";
export const storeRouter = Router();
storeRouter.get("/", requireAuth(), async (_req, res) => { res.json(await prisma.store.findMany()); });
storeRouter.post("/", requireAuth(["ADMIN"]), async (req, res) => {
  const store = await prisma.store.create({ data: req.body });
  res.json(store);
});
