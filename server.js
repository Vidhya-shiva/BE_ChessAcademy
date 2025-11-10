// server.js
import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import cookieParser from 'cookie-parser';
import fs from 'fs';

// Get __dirname equivalent in ES6
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables FIRST
dotenv.config();

// Route files
import blogRoutes from './routes/blogRoutes.js';
import authRoutes from './routes/authRoutes.js';
import testimonialRoutes from './routes/testimonialRoutes.js';
import tournamentRoutes from './routes/tournamentRoutes.js';
// import paymentRoutes from './routes/paymentRoutes.js'; // COMMENTED OUT: Razorpay disabled for QR payment

// Connect to database
import connectDB from './config/db.js';
connectDB();

const app = express();

// CRITICAL: CORS must be BEFORE all routes and middleware
const corsOptions = {
  origin: '*',
  credentials: false,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
  exposedHeaders: ['Content-Length', 'Content-Type']
};

app.use(cors(corsOptions));

// Body parser middleware (increased limit for base64 images)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Cookie parser
app.use(cookieParser());

// Ensure uploads directory exists - CRITICAL FIX
const uploadsPath = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsPath)) {
  fs.mkdirSync(uploadsPath, { recursive: true });
  console.log('✅ Created uploads directory at:', uploadsPath);
}

// Serve static files (uploads) - Use absolute path
app.use('/uploads', express.static(uploadsPath));
console.log('📂 Serving static files from:', uploadsPath);

// Health check route (useful for Render)
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Server is running' });
});

// Mount routers
app.use('/api/blogs', blogRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/testimonials', testimonialRoutes);
app.use('/api/tournaments', tournamentRoutes);
// app.use('/api/payment', paymentRoutes); // COMMENTED OUT: Razorpay disabled for QR payment

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('❌ Error:', err.stack);
  
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Server Error'
  });
});

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  console.log(`🔐 JWT_SECRET loaded: ${process.env.JWT_SECRET ? 'Yes' : 'No'}`);
  console.log(`🌐 CORS enabled for all origins`);
  console.log(`📁 Uploads directory: ${uploadsPath}`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  console.log(`❌ Unhandled Rejection: ${err.message}`);
  server.close(() => process.exit(1));
});