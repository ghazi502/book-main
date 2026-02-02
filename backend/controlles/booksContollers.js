import booksModel from "../models/booksModel.js";
import usersModel from "../models/usersModel.js";
import Recommendation from "../models/recommendationModel.js";

export async function getBook(req, res) {
  try {
    const { id } = req.params;
    const book = await booksModel.findOne({ id: Number(id) });
    if (!book)
      return res
        .status(404)
        .json({ success: false, message: "Book not found" });
    // compute average rating
    const ratings = book.ratings || [];
    const avg = ratings.length
      ? ratings.reduce((s, r) => s + (r.value || 0), 0) / ratings.length
      : null;
    const bookObj = {
      id: book.id,
      title: book.title,
      authors: book.authors,
      publishYear: book.publishYear,
      description: book.description,
      averageRating: avg,
      ratingsCount: ratings.length,
    };
    res.status(200).json({ success: true, book: bookObj });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
}

export async function createBook(req, res) {
  try {
    const { id, title, publishYear, authors, description, userId } = req.body;
    const existBook = await booksModel.findOne({ id });
    if (existBook)
      return res
        .status(400)
        .json({ success: false, message: "Book already exists" });
    const newBook = await booksModel.create({
      id,
      title,
      publishYear,
      authors,
      description,
    });
    // Add to user's books
    if (userId) {
      await usersModel.findByIdAndUpdate(userId, {
        $push: { books: newBook._id },
      });
    }
    res
      .status(201)
      .json({ success: true, message: "Book created", book: newBook });
  } catch (error) {
    console.log("Error creating new book: ", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
}

export async function rateBook(req, res) {
  try {
    const { id } = req.params;
    const { rating } = req.body;
    const userId = req.userId;
    if (!rating || typeof rating !== "number") {
      return res.status(400).json({
        success: false,
        message: "rating is required and must be a number",
      });
    }

    const book = await booksModel.findOne({ id: Number(id) });
    if (!book)
      return res
        .status(404)
        .json({ success: false, message: "Book not found" });

    // if user already rated, replace their rating
    const existingIndex = (book.ratings || []).findIndex(
      (r) => String(r.user) === String(userId),
    );
    if (existingIndex >= 0) {
      book.ratings[existingIndex].value = rating;
    } else {
      book.ratings = book.ratings || [];
      book.ratings.push({ user: userId, value: rating });
    }

    await book.save();

    const ratings = book.ratings || [];
    const avg = ratings.length
      ? ratings.reduce((s, r) => s + (r.value || 0), 0) / ratings.length
      : null;

    res.status(200).json({
      success: true,
      averageRating: avg,
      ratingsCount: ratings.length,
    });
  } catch (error) {
    console.log("Rate error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
}

export async function deleteBook(req, res) {
  try {
    const { id } = req.params;
    const book = await booksModel.findOneAndDelete({ id: Number(id) });
    if (!book)
      return res
        .status(404)
        .json({ success: false, message: "Book not found" });
    res.status(200).json({ success: true, message: "Book deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
}

export async function updateBook(req, res) {
  try {
    const { id } = req.params;
    const updates = req.body;
    const book = await booksModel.findOneAndUpdate(
      { id: Number(id) },
      updates,
      { new: true },
    );
    if (!book)
      return res
        .status(404)
        .json({ success: false, message: "Book not found" });
    res.status(200).json({ success: true, message: "Book updated", book });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
}

export async function searchBooks(req, res) {
  try {
    const { title, author, genre, q } = req.query;
    // Build query for OpenLibrary (no API key required)
    // Prefer q if provided, otherwise combine title/author/genre
    let query = q || "";
    if (!query) {
      const parts = [];
      if (title) parts.push(`title:${title}`);
      if (author) parts.push(`author:${author}`);
      if (genre) parts.push(`subject:${genre}`);
      query = parts.join(" ") || "";
    }

    const url = `https://openlibrary.org/search.json?${query ? `q=${encodeURIComponent(query)}` : ""}&limit=20`;
    const resp = await fetch(url);
    if (!resp.ok)
      return res
        .status(502)
        .json({ success: false, message: "External API error" });
    const data = await resp.json();

    // Normalize a few fields
    const results = (data.docs || []).map((d) => ({
      title: d.title,
      authors: d.author_name ? d.author_name.join(", ") : "",
      publishYear: d.first_publish_year,
      cover_i: d.cover_i,
      olid: d.key, // e.g. "/works/OL123W"
    }));

    res.status(200).json({ success: true, results });
  } catch (error) {
    console.log("Search error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
}

export async function addRecommendation(req, res) {
  try {
    const { title, author, description, rating } = req.body;
    const userId = req.userId;
    if (!title || !author) {
      return res
        .status(400)
        .json({ success: false, message: "Title and author are required" });
    }
    const rec = await Recommendation.create({
      title,
      author,
      description,
      rating,
      user: userId,
      likes: [],
      comments: [],
    });
    res.status(201).json({ success: true, recommendation: rec });
  } catch (error) {
    console.log("Recommendation error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
}

export async function getRecommendations(req, res) {
  try {
    const recs = await Recommendation.find().populate("user", "name email");
    res.status(200).json({ success: true, recommendations: recs });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
}

export async function likeRecommendation(req, res) {
  try {
    const recId = req.params.id;
    const userId = req.userId;
    const rec = await Recommendation.findById(recId);
    if (!rec)
      return res
        .status(404)
        .json({ success: false, message: "Recommendation not found" });

    const idx = (rec.likes || []).findIndex(
      (u) => String(u) === String(userId),
    );
    if (idx >= 0) {
      // unlike
      rec.likes.splice(idx, 1);
    } else {
      rec.likes = rec.likes || [];
      rec.likes.push(userId);
    }
    await rec.save();
    res
      .status(200)
      .json({ success: true, likesCount: rec.likes.length, liked: idx < 0 });
  } catch (error) {
    console.log("Like error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
}

export async function commentRecommendation(req, res) {
  try {
    const recId = req.params.id;
    const userId = req.userId;
    const { text } = req.body;
    if (!text)
      return res
        .status(400)
        .json({ success: false, message: "Comment text required" });
    const rec = await Recommendation.findById(recId);
    if (!rec)
      return res
        .status(404)
        .json({ success: false, message: "Recommendation not found" });
    rec.comments = rec.comments || [];
    rec.comments.push({ user: userId, text });
    await rec.save();
    const last = rec.comments[rec.comments.length - 1];
    const populated = await Recommendation.findById(recId).populate(
      "comments.user",
      "name email",
    );
    res
      .status(201)
      .json({
        success: true,
        comment: populated.comments[populated.comments.length - 1],
      });
  } catch (error) {
    console.log("Comment error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
}

export async function getFeed(req, res) {
  try {
    const userId = req.userId;
    const user = await usersModel.findById(userId).populate("following").lean();
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    const following = (user.following || []).map((u) => u._id);
    let recs;
    if (following.length > 0) {
      recs = await Recommendation.find({ user: { $in: following } })
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .limit(50);
    } else {
      // fallback: highest rated recommendations
      recs = await Recommendation.find()
        .populate("user", "name email")
        .sort({ rating: -1 })
        .limit(50);
    }
    res.status(200).json({ success: true, feed: recs });
  } catch (error) {
    console.log("Feed error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
}
