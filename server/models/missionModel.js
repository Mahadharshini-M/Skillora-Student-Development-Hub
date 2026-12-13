const Mission = require('./mongoose/Mission');
const { parseObjectId } = require('../utils/controllerHelpers');

/**
 * Mission Model - MongoDB/Mongoose operations for Weekly Missions
 */
class MissionModel {
  static async findByUserId(userId) {
    const validUserId = parseObjectId(userId);
    if (!validUserId) return [];

    const docs = await Mission.find({ user_id: validUserId }).sort({ created_at: 1, _id: 1 });
    return docs.map((doc) => doc.toJSON());
  }

  static async findByIdAndUser(id, userId) {
    const validId = parseObjectId(id);
    const validUserId = parseObjectId(userId);
    if (!validId || !validUserId) return null;

    const doc = await Mission.findOne({ _id: validId, user_id: validUserId });
    return doc ? doc.toJSON() : null;
  }

  static async create({ userId, title, isCompleted = false }) {
    const doc = await Mission.create({
      user_id: userId,
      title: String(title || '').trim(),
      is_completed: Boolean(isCompleted),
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
    if (updates.is_completed !== undefined) {
      setFields.is_completed = Boolean(updates.is_completed);
    }

    if (Object.keys(setFields).length === 0) {
      return this.findByIdAndUser(validId, validUserId);
    }

    const updated = await Mission.findOneAndUpdate(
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

    const result = await Mission.deleteOne({ _id: validId, user_id: validUserId });
    return result.deletedCount > 0;
  }

  static async migrateBatch(userId, missionsList) {
    const validUserId = parseObjectId(userId);
    if (!validUserId) return { inserted: 0, missions: [] };

    const existing = await this.findByUserId(validUserId);
    const existingSet = new Set(existing.map((m) => String(m.title || '').trim().toLowerCase()));

    const docsToInsert = [];
    for (const item of missionsList) {
      const cleanTitle = String(item.title || '').trim().slice(0, 150);
      if (!cleanTitle) continue;
      const key = cleanTitle.toLowerCase();
      if (existingSet.has(key)) continue;

      docsToInsert.push({
        user_id: validUserId,
        title: cleanTitle,
        is_completed: Boolean(item.is_completed),
      });
      existingSet.add(key);
    }

    if (docsToInsert.length > 0) {
      await Mission.insertMany(docsToInsert, { ordered: true });
    }

    const updatedList = await this.findByUserId(validUserId);
    return { inserted: docsToInsert.length, missions: updatedList };
  }
}

module.exports = MissionModel;
