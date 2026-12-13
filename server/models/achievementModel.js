const Achievement = require('./mongoose/Achievement');
const { parseObjectId } = require('../utils/controllerHelpers');

/**
 * Achievement Model - MongoDB/Mongoose operations for student achievements
 */
class AchievementModel {
  static async findByUserId(userId) {
    const validUserId = parseObjectId(userId);
    if (!validUserId) return [];

    const docs = await Achievement.find({ user_id: validUserId }).sort({ created_at: -1, _id: -1 });
    return docs.map((doc) => doc.toJSON());
  }

  static async findByIdAndUser(id, userId) {
    const validId = parseObjectId(id);
    const validUserId = parseObjectId(userId);
    if (!validId || !validUserId) return null;

    const doc = await Achievement.findOne({ _id: validId, user_id: validUserId });
    return doc ? doc.toJSON() : null;
  }

  static async create({
    userId,
    title,
    description = '',
    category,
    achievementDate,
    issuingOrganization = null,
    credentialUrl = null,
  }) {
    const doc = await Achievement.create({
      user_id: userId,
      title: String(title || '').trim(),
      description: description && String(description).trim() ? String(description).trim() : null,
      category: String(category || '').trim(),
      achievement_date: String(achievementDate || '').trim(),
      issuing_organization:
        issuingOrganization && String(issuingOrganization).trim()
          ? String(issuingOrganization).trim()
          : null,
      credential_url:
        credentialUrl && String(credentialUrl).trim() ? String(credentialUrl).trim() : null,
    });

    return doc.toJSON();
  }

  static async update(id, userId, updates) {
    const validId = parseObjectId(id);
    const validUserId = parseObjectId(userId);
    if (!validId || !validUserId) return null;

    const setFields = {};

    if (updates.title !== undefined) {
      setFields.title = String(updates.title).trim();
    }
    if (updates.description !== undefined) {
      setFields.description =
        updates.description && String(updates.description).trim()
          ? String(updates.description).trim()
          : null;
    }
    if (updates.category !== undefined) {
      setFields.category = String(updates.category).trim();
    }
    if (updates.achievement_date !== undefined || updates.achievementDate !== undefined) {
      const date =
        updates.achievement_date !== undefined
          ? updates.achievement_date
          : updates.achievementDate;
      setFields.achievement_date = String(date).trim();
    }
    if (updates.issuing_organization !== undefined || updates.issuingOrganization !== undefined) {
      const org =
        updates.issuing_organization !== undefined
          ? updates.issuing_organization
          : updates.issuingOrganization;
      setFields.issuing_organization = org && String(org).trim() ? String(org).trim() : null;
    }
    if (updates.credential_url !== undefined || updates.credentialUrl !== undefined) {
      const url =
        updates.credential_url !== undefined ? updates.credential_url : updates.credentialUrl;
      setFields.credential_url = url && String(url).trim() ? String(url).trim() : null;
    }

    if (Object.keys(setFields).length === 0) {
      return this.findByIdAndUser(validId, validUserId);
    }

    const updated = await Achievement.findOneAndUpdate(
      { _id: validId, user_id: validUserId },
      { $set: setFields },
      { new: true, runValidators: true }
    );

    return updated ? updated.toJSON() : null;
  }

  static async delete(id, userId) {
    const validId = parseObjectId(id);
    const validUserId = parseObjectId(userId);
    if (!validId || !validUserId) return false;

    const result = await Achievement.deleteOne({ _id: validId, user_id: validUserId });
    return result.deletedCount > 0;
  }

  static async getPublicAchievements(userId) {
    const validUserId = parseObjectId(userId);
    if (!validUserId) return [];

    const docs = await Achievement.find({ user_id: validUserId })
      .select('title description category achievement_date issuing_organization credential_url created_at')
      .sort({ created_at: -1, _id: -1 });
    return docs.map((doc) => doc.toJSON());
  }

  static async countByUserId(userId) {
    const validUserId = parseObjectId(userId);
    if (!validUserId) return 0;

    return Achievement.countDocuments({ user_id: validUserId });
  }
}

module.exports = AchievementModel;
