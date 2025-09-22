import { Request, Response, NextFunction } from "express";
import { verifyJwt } from "../utils/jwt";

export function requireAuth(roles?: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const auth = req.headers.authorization || "";
    const token = auth.replace("Bearer ", "");
    try {
      const payload = verifyJwt(token) as any;
      (req as any).user = payload;
      if (roles && !roles.includes(payload.role)) return res.status(403).json({ error: "forbidden" });
      next();
    } catch (e) {
      return res.status(401).json({ error: "unauthorized" });
    }
  }
}
