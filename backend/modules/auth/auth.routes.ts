import express from "express";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import * as authController from "./auth.controller.js";
import { requireAuth } from "./auth.middleware.js";

const router: express.Router = express.Router();

type AsyncRequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
) => Promise<void>;

const asyncHandler = (handler: AsyncRequestHandler): RequestHandler => {
  return (req, res, next) => {
    void handler(req, res, next).catch(next);
  };
};

router.post("/login", asyncHandler(authController.login));
router.post("/logout", authController.logout);
router.get("/me", requireAuth, asyncHandler(authController.currentUser));

export default router;
