import usersModel from "../models/usersModel.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export async function getUser(req, res) {
  try {
    const { email, password } = req.body;
    const user = await usersModel.findOne({ email });
    if (!user)
      return res
        .status(401)
        .json({ success: false, message: "Invalid email or password" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res
        .status(401)
        .json({ success: false, message: "Invalid email or password" });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });

    res.status(200).json({
      success: true,
      user: { id: user._id, name: user.name, email: user.email },
      token,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
}

export async function createUser(req, res) {
  try {
    const { email, name, password } = req.body;
    const existUser = await usersModel.findOne({ email });
    if (existUser)
      return res
        .status(400)
        .json({ success: false, message: "User already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await usersModel.create({
      name,
      email,
      password: hashedPassword,
    });
    return res.status(201).json({
      success: true,
      message: "User created successfully",
      user: { id: newUser._id, name: newUser.name, email: newUser.email },
    });
  } catch (error) {
    console.log("Error creating new user: ", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
}

export async function getUserBooks(req, res) {
  try {
    const userId = req.userId || req.query.userId;
    if (!userId)
      return res
        .status(400)
        .json({ success: false, message: "userId is required" });

    const user = await usersModel.findById(userId).populate("books");
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    res.status(200).json({ success: true, books: user.books });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
}

export async function followUser(req, res) {
  try {
    const targetId = req.params.id;
    const userId = req.userId;
    if (String(targetId) === String(userId))
      return res
        .status(400)
        .json({ success: false, message: "Cannot follow yourself" });
    const target = await usersModel.findById(targetId);
    const user = await usersModel.findById(userId);
    if (!target || !user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });

    user.following = user.following || [];
    target.followers = target.followers || [];
    if (!user.following.find((u) => String(u) === String(targetId)))
      user.following.push(targetId);
    if (!target.followers.find((u) => String(u) === String(userId)))
      target.followers.push(userId);
    await user.save();
    await target.save();
    res.status(200).json({ success: true, message: "Followed user" });
  } catch (error) {
    console.log("Follow error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
}

export async function unfollowUser(req, res) {
  try {
    const targetId = req.params.id;
    const userId = req.userId;
    const target = await usersModel.findById(targetId);
    const user = await usersModel.findById(userId);
    if (!target || !user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    user.following = (user.following || []).filter(
      (u) => String(u) !== String(targetId),
    );
    target.followers = (target.followers || []).filter(
      (u) => String(u) !== String(userId),
    );
    await user.save();
    await target.save();
    res.status(200).json({ success: true, message: "Unfollowed user" });
  } catch (error) {
    console.log("Unfollow error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
}
