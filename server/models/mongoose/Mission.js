const mongoose = require('mongoose');
const { applyStandardSerialization, TIMESTAMP_OPTIONS } = require('./schemaHelpers');

const missionSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Mission title is required'],
      trim: true,
      minlength: [1, 'Mission title must be between 1 and 150 characters'],
      maxlength: [150, 'Mission title must be between 1 and 150 characters'],
    },
    is_completed: {
      type: Boolean,
      required: true,
      default: false,
    },
  },
  {
    collection: 'missions',
    timestamps: TIMESTAMP_OPTIONS,
  }
);

missionSchema.index({ user_id: 1, created_at: 1, _id: 1 });

applyStandardSerialization(missionSchema);

module.exports = mongoose.models.Mission || mongoose.model('Mission', missionSchema);
