import express from "express";
import * as employeeController from "./employee.controller.js";
import { requireAuth } from "../auth/auth.middleware.js";

const router: express.Router = express.Router();

router.get("/", requireAuth, employeeController.getEmployees);
router.post("/", requireAuth, employeeController.createEmployeeController);
router.get("/:id", requireAuth, employeeController.getEmployeeByIdController);
router.put("/:id", requireAuth, employeeController.updateEmployeeController);
router.delete("/:id", requireAuth, employeeController.deleteEmployeeController);

export default router;
