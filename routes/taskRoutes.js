import express from "express";
import {
  createTask,
  deleteTask,
  getTaskById,
  getTaskReports,
  getTasks,
  updateTask,
  updateTaskStatus,
} from "../controllers/taskController.js";
import { adminOnly, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.route("/").get(protect, getTasks).post(protect, createTask);
router.get("/reports/summary", protect, adminOnly, getTaskReports);
router
  .route("/:id")
  .get(protect, getTaskById)
  .put(protect, updateTask)
  .delete(protect, deleteTask);
router.patch("/:id/status", protect, updateTaskStatus);

export default router;
