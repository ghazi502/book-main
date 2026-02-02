import mongoose from "mongoose";

const BooksSchema = new mongoose.Schema(
  {
    id: Number,
    title: String,
    description: String,
    publishYear: Number,
    authors: String,
    ratings: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Users",
        },
        value: Number,
      },
    ],
  },
  { timestamps: true },
);

export default mongoose.model("Books", BooksSchema);
