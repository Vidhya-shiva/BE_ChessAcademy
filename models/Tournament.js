// models/Tournament.js
import mongoose from 'mongoose';

const tournamentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Tournament name is required'],
    trim: true
  },
  date: {
    type: Date,
    required: [true, 'Tournament date is required']
  },
  time: {
    type: String,
    required: [true, 'Tournament time is required']
  },
  location: {
    type: String,
    required: [true, 'Location is required'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Description is required']
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: ['Open', 'Junior', 'Rapid', 'Blitz', 'Classical', 'Team']
  },
  registrationDeadline: {
    type: Date,
    required: [true, 'Registration deadline is required']
  },
  maxParticipants: {
    type: Number,
    required: [true, 'Max participants is required'],
    min: 1
  },
  currentParticipants: {
    type: Number,
    default: 0,
    min: 0
  },
  entryFee: {
    type: String,
    required: [true, 'Entry fee is required']
  },
  prizes: {
    type: String,
    required: [true, 'Prizes information is required']
  },
  status: {
    type: String,
    enum: ['upcoming', 'ongoing', 'completed', 'cancelled'],
    default: 'upcoming'
  },
  
  // NEW: Dynamic Registration Form Fields
  registrationFormFields: [{
    fieldName: {
      type: String,
      required: true,
      enum: [
        'name',
        'dateOfBirth',
        'school',
        'contactNo',
        'district',
        'category',
        'photoId',
        'aadharNo',
        'ageGroup',
        'rating',
        'screenshotUpload'
      ]
    },
    fieldLabel: {
      type: String,
      required: true
    },
    fieldType: {
      type: String,
      required: true,
      enum: ['text', 'date', 'phone', 'file', 'number']
    },
    isRequired: {
      type: Boolean,
      default: true
    }
  }],
  
  registeredPlayers: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    name: String,
    email: String,
    registeredAt: {
      type: Date,
      default: Date.now
    },
    // NEW: Store dynamic form data
    formData: {
      type: Map,
      of: mongoose.Schema.Types.Mixed
    },
    // NEW: Store uploaded files paths
    uploadedFiles: {
      type: Map,
      of: String
    }
  }],
  
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Index for efficient queries
tournamentSchema.index({ date: 1, category: 1 });
tournamentSchema.index({ status: 1 });

const Tournament = mongoose.model('Tournament', tournamentSchema);

export default Tournament;