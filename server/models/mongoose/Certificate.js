const mongoose = require('mongoose');
const { applyStandardSerialization, TIMESTAMP_OPTIONS } = require('./schemaHelpers');

const certificateSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Certificate title is required'],
      trim: true,
      minlength: [1, 'Certificate title must be between 1 and 150 characters'],
      maxlength: [150, 'Certificate title must be between 1 and 150 characters'],
    },
    issuing_organization: {
      type: String,
      required: [true, 'Issuing organization is required'],
      trim: true,
      minlength: [1, 'Issuing organization must be between 1 and 150 characters'],
      maxlength: [150, 'Issuing organization must be between 1 and 150 characters'],
    },
    issue_date: {
      type: String,
      required: [true, 'Issue date is required'],
      trim: true,
      minlength: [1, 'Issue date must be between 1 and 50 characters'],
      maxlength: [50, 'Issue date must be between 1 and 50 characters'],
    },
    credential_id: {
      type: String,
      trim: true,
      default: null,
      maxlength: [100, 'Credential ID must not exceed 100 characters'],
    },
    credential_url: {
      type: String,
      trim: true,
      default: null,
      maxlength: 255,
    },
    certificate_file: {
      type: String,
      trim: true,
      default: null,
      maxlength: 255,
    },
  },
  {
    collection: 'certificates',
    timestamps: TIMESTAMP_OPTIONS,
  }
);

certificateSchema.index({ user_id: 1, created_at: -1, _id: -1 });

applyStandardSerialization(certificateSchema);

module.exports = mongoose.models.Certificate || mongoose.model('Certificate', certificateSchema);
