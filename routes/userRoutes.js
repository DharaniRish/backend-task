import express from "express";
import { deleteUser, getUserById, getUsers } from "../controllers/userController.js";
import { adminOnly, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, adminOnly);
router.route("/").get(getUsers);
router.route("/:id").get(getUserById).delete(deleteUser);

export default router;
