const mongoose = require('mongoose');
const { applyStandardSerialization, TIMESTAMP_OPTIONS } = require('./schemaHelpers');

const projectSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Project title is required'],
      trim: true,
      minlength: [1, 'Project title must be between 1 and 150 characters'],
      maxlength: [150, 'Project title must be between 1 and 150 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: null,
      maxlength: [2000, 'Description must not exceed 2000 characters'],
    },
    technologies: {
      type: String,
      trim: true,
      default: null,
      maxlength: [255, 'Technologies must not exceed 255 characters'],
    },
    project_url: {
      type: String,
      trim: true,
      default: null,
      maxlength: 255,
    },
    github_url: {
      type: String,
      trim: true,
      default: null,
      maxlength: 255,
    },
    status: {
      type: String,
      enum: {
        values: ['In Progress', 'Completed', 'Planned'],
        message: 'Status must be In Progress, Completed, or Planned',
      },
      default: 'In Progress',
    },
  },
  {
    collection: 'projects',
    timestamps: TIMESTAMP_OPTIONS,
  }
);

projectSchema.index({ user_id: 1, updated_at: -1, _id: -1 });

applyStandardSerialization(projectSchema);

module.exports = mongoose.models.Project || mongoose.model('Project', projectSchema);
