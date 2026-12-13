const mongoose = require('mongoose');
const { applyStandardSerialization, TIMESTAMP_OPTIONS } = require('./schemaHelpers');

const resumeSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    file_name: {
      type: String,
      required: [true, 'Resume file name is required'],
      trim: true,
      maxlength: 255,
    },
    file_path: {
      type: String,
      required: [true, 'Resume file path is required'],
      trim: true,
      maxlength: 255,
    },
    file_type: {
      type: String,
      required: [true, 'Resume MIME type is required'],
      trim: true,
      maxlength: 120,
    },
    file_size: {
      type: Number,
      required: [true, 'Resume file size is required'],
      min: [1, 'Resume file size must be a positive integer'],
      validate: {
        validator: (val) => Number.isInteger(val) && val > 0,
        message: 'Resume file size must be a positive integer',
      },
    },
    is_primary: {
      type: Boolean,
      required: true,
      default: false,
    },
  },
  {
    collection: 'resumes',
    timestamps: TIMESTAMP_OPTIONS,
  }
);

resumeSchema.index({ user_id: 1, is_primary: -1, created_at: -1, _id: -1 });
// Enforce at most one primary resume per student at the database index level
resumeSchema.index(
  { user_id: 1 },
  { unique: true, partialFilterExpression: { is_primary: true }, name: 'uq_user_primary_resume' }
);

/**
 * Atomically promote one resume as primary for a student while clearing any other primary flag.
 */
resumeSchema.statics.setPrimaryForUser = async function setPrimaryForUser(resumeId, userId) {
  const session = await mongoose.startSession();
  try {
    let updatedDoc = null;
    await session.withTransaction(async () => {
      const target = await this.findOne({ _id: resumeId, user_id: userId }).session(session);
      if (!target) {
        updatedDoc = null;
        return;
      }

      await this.updateMany(
        { user_id: userId, _id: { $ne: target._id }, is_primary: true },
        { $set: { is_primary: false } }
      ).session(session);

      if (!target.is_primary) {
        target.is_primary = true;
        await target.save({ session });
      }
      updatedDoc = target;
    });
    return updatedDoc;
  } finally {
    await session.endSession();
  }
};

applyStandardSerialization(resumeSchema);

module.exports = mongoose.models.Resume || mongoose.model('Resume', resumeSchema);
