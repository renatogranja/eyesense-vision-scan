import { Router } from "express";
import bcrypt from "bcrypt";
import { prisma } from "../db";
import { signJwt } from "../utils/jwt";

export const authRouter = Router();
authRouter.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return res.status(400).json({ error: "invalid_credentials" });
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(400).json({ error: "invalid_credentials" });
  const token = signJwt({ id: user.id, role: user.role, name: user.name });
  res.json({ token });
});
