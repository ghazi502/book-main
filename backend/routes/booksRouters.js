import { Router } from "express";
import {
  getBook,
  createBook,
  deleteBook,
  updateBook,
  searchBooks,
  addRecommendation,
  getRecommendations,
  rateBook,
  likeRecommendation,
  commentRecommendation,
  getFeed,
} from "../controlles/booksContollers.js";
import auth from "../middleware/authMiddleware.js";

const booksRouter = Router();

booksRouter.get("/search", searchBooks);
booksRouter.get("/recommendations", getRecommendations);
booksRouter.post("/recommendations", auth, addRecommendation);
booksRouter.post("/recommendations/feed", auth, getFeed);
booksRouter.post("/recommendations/:id/like", auth, likeRecommendation);
booksRouter.post("/recommendations/:id/comment", auth, commentRecommendation);

booksRouter.get("/:id", getBook);
booksRouter.post("/", auth, createBook);
booksRouter.post("/:id/rate", auth, rateBook);
booksRouter.delete("/:id", auth, deleteBook);
booksRouter.put("/:id", auth, updateBook);

export default booksRouter;
