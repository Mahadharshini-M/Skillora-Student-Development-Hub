const mongoose = require('mongoose');
const { applyStandardSerialization, TIMESTAMP_OPTIONS } = require('./schemaHelpers');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be between 2 and 120 characters'],
      maxlength: [120, 'Name must be between 2 and 120 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: [191, 'Email must not exceed 191 characters'],
      match: [EMAIL_REGEX, 'Please provide a valid email address'],
    },
    // Password hashes are never automatically re-hashed here and are excluded by default
    password: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
      maxlength: 255,
    },
    department: {
      type: String,
      trim: true,
      default: 'Information Technology',
      maxlength: [100, 'Department must not exceed 100 characters'],
    },
    college: {
      type: String,
      trim: true,
      default: 'Skillora Academy',
      maxlength: [150, 'College must not exceed 150 characters'],
    },
    bio: {
      type: String,
      trim: true,
      default: null,
      maxlength: [500, 'Bio must not exceed 500 characters'],
    },
    avatar_initials: {
      type: String,
      trim: true,
      default: 'ST',
      maxlength: 10,
    },
    profile_picture: {
      type: String,
      trim: true,
      default: null,
      maxlength: 255,
    },
    is_public: {
      type: Boolean,
      required: true,
      default: true,
      index: true,
    },
    graduation_year: {
      type: Number,
      default: null,
      validate: {
        validator: (val) =>
          val === null ||
          val === undefined ||
          (Number.isInteger(val) && val >= 1990 && val <= 2100),
        message: 'Graduation year must be between 1990 and 2100',
      },
    },
  },
  {
    collection: 'users',
    timestamps: TIMESTAMP_OPTIONS,
  }
);

userSchema.index({ is_public: 1, created_at: -1, _id: -1 });

applyStandardSerialization(userSchema, { stripFields: ['password'] });

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
