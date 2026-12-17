import express from "express";
import * as clientController from "./client.controller.js";
import { requireAuth } from "../auth/auth.middleware.js";

const router: express.Router = express.Router();

router.get("/", requireAuth, clientController.getClients);
router.post("/", requireAuth, clientController.createClientController);
router.get("/:id", requireAuth, clientController.getClientByIdController);
router.put("/:id", requireAuth, clientController.updateClientController);
router.delete("/:id", requireAuth, clientController.deleteClientController);

export default router;
