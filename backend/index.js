import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import usersRouters from "./routes/usersRouters.js";
import booksRouter from "./routes/booksRouters.js";
import { connectDB } from "./connect/connectDb.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || "development";

// Middleware
app.use(
  cors({
    origin: process.env.CORS_ORIGIN?.split(",") || ["http://localhost:3000"],
    credentials: true,
  }),
);
app.use(express.json());

// Health Check Endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    timestamp: new Date().toISOString(),
    environment: NODE_ENV,
    uptime: process.uptime(),
  });
});

// API Routes
app.use("/users", usersRouters);
app.use("/books", booksRouter);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

// Error Handler
app.use((err, req, res, next) => {
  console.error("Error:", err);
  res.status(500).json({
    success: false,
    message: NODE_ENV === "production" ? "Server error" : err.message,
  });
});

// Database Connection & Server Start
connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`✅ Server is running on port ${PORT} [${NODE_ENV}]`);
    });
  })
  .catch((err) => {
    console.error("❌ Failed to connect to database:", err);
    process.exit(1);
  });

// Graceful Shutdown
process.on("SIGINT", () => {
  console.log("🛑 Shutting down gracefully...");
  process.exit(0);
});
