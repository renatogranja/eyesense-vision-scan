import { Router } from "express";
import { prisma } from "../db";
import { requireAuth } from "../mw/auth";
export const captureRouter = Router();

captureRouter.post("/", requireAuth(["PROMOTOR","SUPERVISOR"]), async (req, res) => {
  const { visitId, category, imageUrl, meta } = req.body;
  const cap = await prisma.capture.create({ data: { visitId, category, imageUrl, meta } });
  // TODO: Enfileirar job de processamento (OCR/VC) aqui (ex: BullMQ)
  res.json(cap);
});

captureRouter.get("/:id/readings", requireAuth(), async (req, res) => {
  const readings = await prisma.reading.findMany({ where: { captureId: req.params.id } });
  res.json(readings);
});
