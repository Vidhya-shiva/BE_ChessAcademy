// models/Testimonial.js
import mongoose from 'mongoose';

const testimonialSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a name'],
    trim: true
  },
  role: {
    type: String,
    required: [true, 'Please add a role/description'],
    trim: true
  },
  rating: {
    type: Number,
    required: [true, 'Please add a rating'],
    min: 1,
    max: 5,
    default: 5
  },
  text: {
    type: String,
    required: [true, 'Please add testimonial text'],
    trim: true
  },
  avatar: {
    type: String,
    default: ''
  },
  avatarImage: {
    type: String,
    default: ''
  },
  piece: {
    type: String,
    default: '♔'
  },
  color: {
    type: String,
    default: 'from-amber-700 to-amber-600'
  },
  isPublished: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

export default mongoose.model('Testimonial', testimonialSchema);