import mongoose from "mongoose";

const UsersSchema = new mongoose.Schema(
  {
    name: String,
    password: String,
    email: String,
    books: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Books",
      },
    ],
    followers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Users",
      },
    ],
    following: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Users",
      },
    ],
  },
  { timestamps: true },
);

export default mongoose.model("Users", UsersSchema);
