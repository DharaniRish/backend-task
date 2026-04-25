import User from "../models/User.js";
import Task from "../models/Task.js";

export const getUsers = async (req, res) => {
  const users = await User.find().select("-password").sort({ createdAt: -1 });
  res.json(users);
};

export const getUserById = async (req, res) => {
  const user = await User.findById(req.params.id).select("-password");

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  const taskCount = await Task.countDocuments({ userId: user._id });

  res.json({
    ...user.toObject(),
    taskCount,
  });
};

export const deleteUser = async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  if (String(user._id) === String(req.user._id)) {
    res.status(400);
    throw new Error("You cannot delete your own account");
  }

  await Promise.all([Task.deleteMany({ userId: user._id }), user.deleteOne()]);
  res.json({ message: "User deleted successfully" });
};
