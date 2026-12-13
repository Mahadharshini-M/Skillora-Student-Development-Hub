const { mongoose } = require('../config/mongodb');
const Resume = require('./mongoose/Resume');
const { parseObjectId } = require('../utils/controllerHelpers');

/**
 * Resume Model - MongoDB/Mongoose operations for student resumes
 */
class ResumeModel {
  static async findByUserId(userId) {
    const validUserId = parseObjectId(userId);
    if (!validUserId) return [];

    const docs = await Resume.find({ user_id: validUserId }).sort({
      is_primary: -1,
      created_at: -1,
      _id: -1,
    });
    return docs.map((doc) => doc.toJSON());
  }

  static async findByIdAndUser(id, userId) {
    const validId = parseObjectId(id);
    const validUserId = parseObjectId(userId);
    if (!validId || !validUserId) return null;

    const doc = await Resume.findOne({ _id: validId, user_id: validUserId });
    return doc ? doc.toJSON() : null;
  }

  /**
   * Create a new resume record atomically while guaranteeing at most one primary resume per student
   */
  static async create({
    userId,
    fileName,
    filePath,
    fileType,
    fileSize,
    isPrimary = false,
  }) {
    const validUserId = parseObjectId(userId);
    if (!validUserId) throw new Error('Valid user ID is required.');

    const session = await mongoose.startSession();
    try {
      let createdDoc = null;
      await session.withTransaction(async () => {
        const existingCount = await Resume.countDocuments({ user_id: validUserId }).session(session);
        const shouldBePrimary = existingCount === 0 ? true : Boolean(isPrimary);

        if (shouldBePrimary) {
          await Resume.updateMany(
            { user_id: validUserId, is_primary: true },
            { $set: { is_primary: false } }
          ).session(session);
        }

        const [doc] = await Resume.create(
          [
            {
              user_id: validUserId,
              file_name: fileName,
              file_path: filePath,
              file_type: fileType,
              file_size: fileSize,
              is_primary: shouldBePrimary,
            },
          ],
          { session }
        );
        createdDoc = doc;
      });
      return createdDoc ? createdDoc.toJSON() : null;
    } finally {
      await session.endSession();
    }
  }

  static async setPrimary(id, userId) {
    const validId = parseObjectId(id);
    const validUserId = parseObjectId(userId);
    if (!validId || !validUserId) return null;

    const updated = await Resume.setPrimaryForUser(validId, validUserId);
    return updated ? updated.toJSON() : null;
  }

  /**
   * Delete a resume and automatically promote the newest remaining resume if it was primary
   */
  static async delete(id, userId) {
    const validId = parseObjectId(id);
    const validUserId = parseObjectId(userId);
    if (!validId || !validUserId) return false;

    const session = await mongoose.startSession();
    try {
      let deleted = false;
      await session.withTransaction(async () => {
        const existing = await Resume.findOne({ _id: validId, user_id: validUserId }).session(
          session
        );
        if (!existing) {
          deleted = false;
          return;
        }

        const wasPrimary = Boolean(existing.is_primary);
        await Resume.deleteOne({ _id: validId, user_id: validUserId }).session(session);

        if (wasPrimary) {
          const nextResume = await Resume.findOne({ user_id: validUserId })
            .sort({ created_at: -1, _id: -1 })
            .session(session);
          if (nextResume) {
            nextResume.is_primary = true;
            await nextResume.save({ session });
          }
        }
        deleted = true;
      });
      return deleted;
    } finally {
      await session.endSession();
    }
  }
}

module.exports = ResumeModel;
