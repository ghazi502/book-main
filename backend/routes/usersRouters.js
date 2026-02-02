import { Router } from "express";
import {
  getUser,
  createUser,
  getUserBooks,
  followUser,
  unfollowUser,
} from "../controlles/userControllers.js";
import auth from "../middleware/authMiddleware.js";

const usersRouter = Router();

usersRouter.post("/register", createUser);
usersRouter.post("/login", getUser);
usersRouter.get("/books", auth, getUserBooks);
usersRouter.post("/:id/follow", auth, followUser);
usersRouter.post("/:id/unfollow", auth, unfollowUser);

export default usersRouter;
