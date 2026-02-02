import mongoose from "mongoose";

const CommentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Users",
    },
    text: String,
  },
  { timestamps: true },
);

const RecommendationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    author: { type: String, required: true },
    description: { type: String },
    rating: { type: Number, min: 0, max: 5 },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Users",
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Users",
      },
    ],
    comments: [CommentSchema],
  },
  { timestamps: true },
);

export default mongoose.model("Recommendation", RecommendationSchema);
