/**
 * Shared Mongoose schema options & serialization helpers for API compatibility.
 * Converts `_id` -> `id` string, strips `__v` and optional sensitive fields,
 * and serializes unpopulated `ObjectId` references cleanly.
 */

function isObjectIdInstance(val) {
  return (
    val !== null &&
    val !== undefined &&
    typeof val === 'object' &&
    (val._bsontype === 'ObjectId' || typeof val.toHexString === 'function')
  );
}

function applyStandardSerialization(schema, { stripFields = [] } = {}) {
  // Store original MySQL integer ID on migrated docs while keeping it hidden from API responses
  schema.add({
    legacy_id: {
      type: Number,
      default: undefined,
      select: false,
    },
  });
  schema.index({ legacy_id: 1 }, { unique: true, sparse: true });

  const transform = (_doc, ret) => {
    if (ret._id !== undefined) {
      ret.id = String(ret._id);
      delete ret._id;
    }
    delete ret.__v;
    delete ret.legacy_id;

    if (isObjectIdInstance(ret.user_id)) {
      ret.user_id = ret.user_id.toString();
    }

    for (const field of stripFields) {
      delete ret[field];
    }

    return ret;
  };

  schema.set('toJSON', { virtuals: false, transform });
  schema.set('toObject', { virtuals: false, transform });
}

const TIMESTAMP_OPTIONS = {
  createdAt: 'created_at',
  updatedAt: 'updated_at',
};

module.exports = {
  applyStandardSerialization,
  TIMESTAMP_OPTIONS,
};
