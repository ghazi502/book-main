import { connect } from "mongoose";

export const connectDB = async () => {
  try {
    await connect(process.env.DB_URL);
    console.log("Connected to DB ✅");
  } catch (error) {
    console.log("error in connecting to db");
  }
};