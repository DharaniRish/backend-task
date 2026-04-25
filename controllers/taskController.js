import mongoose from "mongoose";
import Task from "../models/Task.js";
import Category from "../models/Category.js";
import User from "../models/User.js";

const buildTaskQuery = (req) => {
  const query = req.user.role === "admin" ? {} : { userId: req.user._id };
  const { search, status, priority, category, date } = req.query;

  if (search) {
    query.title = { $regex: search, $options: "i" };
  }
  if (status) {
    query.status = status;
  }
  if (priority) {
    query.priority = priority;
  }
  if (category) {
    query.category = category;
  }
  if (date) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    query.dueDate = { $gte: start, $lt: end };
  }

  return query;
};

const ensureCategory = async (req, categoryId, customCategory) => {
  if (categoryId && mongoose.Types.ObjectId.isValid(categoryId)) {
    const category = await Category.findOne({
      _id: categoryId,
      $or: [{ userId: req.user._id }, { userId: null }],
    });

    if (!category) {
      throw new Error("Selected category not found");
    }

    return category;
  }

  if (!customCategory?.name) {
    throw new Error("Category is required");
  }

  const category = await Category.findOneAndUpdate(
    {
      name: customCategory.name.trim(),
      userId: req.user._id,
    },
    {
      name: customCategory.name.trim(),
      color: customCategory.color || "#475569",
      userId: req.user._id,
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    }
  );

  return category;
};

export const getTasks = async (req, res) => {
  const tasks = await Task.find(buildTaskQuery(req))
    .populate("category", "name color")
    .populate("userId", "name email")
    .sort({ dueDate: 1, dueTime: 1, createdAt: -1 });

  res.json(tasks);
};

export const getTaskById = async (req, res) => {
  const query = req.user.role === "admin"
    ? { _id: req.params.id }
    : { _id: req.params.id, userId: req.user._id };

  const task = await Task.findOne(query).populate("category", "name color");

  if (!task) {
    res.status(404);
    throw new Error("Task not found");
  }

  res.json(task);
};

export const createTask = async (req, res) => {
  const { title, description, category, customCategory, priority, status, dueDate, dueTime } = req.body;

  if (!title || !dueDate) {
    res.status(400);
    throw new Error("Title and due date are required");
  }

  const resolvedCategory = await ensureCategory(req, category, customCategory);

  const task = await Task.create({
    title,
    description,
    category: resolvedCategory._id,
    priority,
    status,
    dueDate,
    dueTime,
    userId: req.user._id,
  });

  const populatedTask = await task.populate("category", "name color");
  res.status(201).json(populatedTask);
};

export const updateTask = async (req, res) => {
  const task = await Task.findOne({
    _id: req.params.id,
    ...(req.user.role === "admin" ? {} : { userId: req.user._id }),
  });

  if (!task) {
    res.status(404);
    throw new Error("Task not found");
  }

  const resolvedCategory = await ensureCategory(req, req.body.category, req.body.customCategory);

  task.title = req.body.title ?? task.title;
  task.description = req.body.description ?? task.description;
  task.category = resolvedCategory._id;
  task.priority = req.body.priority ?? task.priority;
  task.status = req.body.status ?? task.status;
  task.dueDate = req.body.dueDate ?? task.dueDate;
  task.dueTime = req.body.dueTime ?? task.dueTime;

  await task.save();
  const populatedTask = await task.populate("category", "name color");
  res.json(populatedTask);
};

export const deleteTask = async (req, res) => {
  const task = await Task.findOne({
    _id: req.params.id,
    ...(req.user.role === "admin" ? {} : { userId: req.user._id }),
  });

  if (!task) {
    res.status(404);
    throw new Error("Task not found");
  }

  await task.deleteOne();
  res.json({ message: "Task deleted successfully" });
};

export const updateTaskStatus = async (req, res) => {
  const task = await Task.findOne({
    _id: req.params.id,
    ...(req.user.role === "admin" ? {} : { userId: req.user._id }),
  });

  if (!task) {
    res.status(404);
    throw new Error("Task not found");
  }

  task.status = req.body.status || task.status;
  await task.save();
  const populatedTask = await task.populate("category", "name color");
  res.json(populatedTask);
};

export const getTaskReports = async (req, res) => {
  const [taskStats, recentUsers, totalUsers] = await Promise.all([
    Task.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]),
    User.find().sort({ createdAt: -1 }).limit(5).select("name email role createdAt"),
    User.countDocuments(),
  ]);

  res.json({
    totalUsers,
    taskStats,
    recentUsers,
  });
};
