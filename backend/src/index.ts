import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";

import authRoutes from "./routes/auth.routes";
import adminRoutes from "./routes/admin.routes";
import studentRoutes from "./routes/student.routes";
import examRoutes from "./routes/exam.routes";
import instructorRoutes from "./routes/instructor.routes";
import staffRoutes from "./routes/staff.routes";
import { authenticate } from "./middleware/auth.middleware";
import { getImage } from "./controllers/question.controller";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/exam", examRoutes);
app.use("/api/instructor", instructorRoutes);
app.use("/api/staff", staffRoutes);
app.get("/api/images/:id", authenticate, getImage);

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", message: "Dalocha Secondary and Preparatory School Entrance Exam API is running" });
});

// Global error handler
app.use((err: Error & { type?: string }, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err.type === "entity.too.large") {
    res.status(413).json({ error: "The file is too large" });
    return;
  }
  console.error(err.stack);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`🚀 Dalocha Entrance Exam Backend running on port ${PORT}`);
});

export default app;
