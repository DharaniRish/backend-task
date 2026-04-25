import Category from "../models/Category.js";

export const getCategories = async (req, res) => {
  const categories = await Category.find({
    $or: [{ userId: req.user._id }, { userId: null }],
  }).sort({ createdAt: 1 });

  res.json(categories);
};

export const createCategory = async (req, res) => {
  const { name, color } = req.body;

  if (!name) {
    res.status(400);
    throw new Error("Category name is required");
  }

  const category = await Category.findOneAndUpdate(
    {
      name: name.trim(),
      userId: req.user._id,
    },
    {
      name: name.trim(),
      color: color || "#475569",
      userId: req.user._id,
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    }
  );

  res.status(201).json(category);
};
