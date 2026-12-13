const mongoose = require('mongoose');
const { applyStandardSerialization, TIMESTAMP_OPTIONS } = require('./schemaHelpers');

const skillSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Skill name is required'],
      trim: true,
      minlength: [1, 'Skill name must be between 1 and 120 characters'],
      maxlength: [120, 'Skill name must be between 1 and 120 characters'],
    },
    category: {
      type: String,
      required: [true, 'Skill category is required'],
      trim: true,
      minlength: [1, 'Category is required'],
      maxlength: [80, 'Category must not exceed 80 characters'],
    },
    proficiency_level: {
      type: String,
      enum: {
        values: ['Beginner', 'Intermediate', 'Advanced'],
        message: 'Proficiency level must be Beginner, Intermediate, or Advanced',
      },
      default: 'Beginner',
    },
    progress: {
      type: Number,
      default: 0,
      min: [0, 'Progress must be between 0 and 100'],
      max: [100, 'Progress must be between 0 and 100'],
      validate: {
        validator: (val) => Number.isInteger(val),
        message: 'Progress must be an integer between 0 and 100',
      },
    },
  },
  {
    collection: 'skills',
    timestamps: TIMESTAMP_OPTIONS,
  }
);

// Case-insensitive unique skill name per student (mirrors MySQL uq_user_skill_name + LOWER(TRIM(name)))
skillSchema.index(
  { user_id: 1, name: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } }
);
skillSchema.index({ user_id: 1, updated_at: -1, _id: -1 });

applyStandardSerialization(skillSchema);

module.exports = mongoose.models.Skill || mongoose.model('Skill', skillSchema);
