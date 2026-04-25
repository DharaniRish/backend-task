import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Category from "../models/Category.js";

const defaultCategories = [
  { name: "Personal", color: "#0f766e" },
  { name: "Work", color: "#2563eb" },
  { name: "Health", color: "#16a34a" },
  { name: "Study", color: "#7c3aed" },
];

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });

const assignRoleForEmail = (email) => {
  const adminEmails = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  return adminEmails.includes(email.toLowerCase()) ? "admin" : "user";
};

const seedDefaultCategories = async (userId) => {
  await Category.insertMany(
    defaultCategories.map((category) => ({
      ...category,
      userId,
    })),
    { ordered: false }
  ).catch(() => null);
};

export const registerUser = async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    res.status(400);
    throw new Error("Name, email, and password are required");
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    res.status(400);
    throw new Error("User already exists");
  }

  const user = await User.create({
    name,
    email,
    password,
    role: assignRoleForEmail(email),
  });

  await seedDefaultCategories(user._id);

  res.status(201).json({
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    token: generateToken(user._id),
  });
};

export const loginUser = async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });
  if (!user || !(await user.matchPassword(password))) {
    res.status(401);
    throw new Error("Invalid email or password");
  }

  res.json({
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    token: generateToken(user._id),
  });
};

export const getProfile = async (req, res) => {
  const categories = await Category.find({
    $or: [{ userId: req.user._id }, { userId: null }],
  }).sort({ createdAt: 1 });

  res.json({
    ...req.user.toObject(),
    categories,
  });
};
