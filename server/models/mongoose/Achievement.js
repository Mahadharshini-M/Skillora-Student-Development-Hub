const mongoose = require('mongoose');
const { applyStandardSerialization, TIMESTAMP_OPTIONS } = require('./schemaHelpers');

const ACHIEVEMENT_CATEGORIES = [
  'Academic',
  'Hackathon',
  'Competition',
  'Leadership',
  'Certification',
  'Sports',
  'Extracurricular',
  'Other',
];

const achievementSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Achievement title is required'],
      trim: true,
      minlength: [1, 'Achievement title must be between 1 and 150 characters'],
      maxlength: [150, 'Achievement title must be between 1 and 150 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: null,
      maxlength: [2000, 'Description must not exceed 2000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      enum: {
        values: ACHIEVEMENT_CATEGORIES,
        message: `Category must be one of: ${ACHIEVEMENT_CATEGORIES.join(', ')}`,
      },
      maxlength: 50,
    },
    achievement_date: {
      type: String,
      required: [true, 'Achievement date is required'],
      trim: true,
      minlength: [1, 'Achievement date is required'],
      maxlength: [50, 'Achievement date must not exceed 50 characters'],
    },
    issuing_organization: {
      type: String,
      trim: true,
      default: null,
      maxlength: [150, 'Issuing organization must not exceed 150 characters'],
    },
    credential_url: {
      type: String,
      trim: true,
      default: null,
      maxlength: 255,
    },
  },
  {
    collection: 'achievements',
    timestamps: TIMESTAMP_OPTIONS,
  }
);

achievementSchema.index({ user_id: 1, created_at: -1, _id: -1 });

applyStandardSerialization(achievementSchema);

module.exports = mongoose.models.Achievement || mongoose.model('Achievement', achievementSchema);
