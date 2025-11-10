import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { 
  getAllBlogs, 
  getBlog, 
  createBlog, 
  updateBlog, 
  deleteBlog,
  getFeaturedBlogs,
  getBlogsByCategory
} from '../controllers/blogController.js';

import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Get __dirname equivalent in ES6
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure uploads directory exists - CRITICAL FIX
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
  console.log('✅ Uploads directory created:', uploadsDir);
} else {
  console.log('✅ Uploads directory exists:', uploadsDir);
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir); // Use absolute path instead of relative
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const filename = file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname);
    console.log('📁 Saving file as:', filename);
    cb(null, filename);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
  fileFilter: function (req, file, cb) {
    console.log('📤 File upload attempt:', file.originalname, 'Type:', file.mimetype);
    // Allow all file types
    cb(null, true);
  }
});

// Public routes
router.get('/', getAllBlogs);
router.get('/featured', getFeaturedBlogs);
router.get('/category/:category', getBlogsByCategory);
router.get('/:id', getBlog);

// Protected routes (admin only)
router.post('/', protect, authorize('admin'), upload.single('media'), createBlog);
router.put('/:id', protect, authorize('admin'), upload.single('media'), updateBlog);
router.delete('/:id', protect, authorize('admin'), deleteBlog);

export default router;