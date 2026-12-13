const Skill = require('./mongoose/Skill');
const { parseObjectId } = require('../utils/controllerHelpers');

function escapeRegex(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Skill Model - MongoDB/Mongoose operations for student skills
 */
class SkillModel {
  static async findByUserId(userId) {
    const validUserId = parseObjectId(userId);
    if (!validUserId) return [];

    const docs = await Skill.find({ user_id: validUserId }).sort({ updated_at: -1, _id: -1 });
    return docs.map((doc) => doc.toJSON());
  }

  static async findByIdAndUser(id, userId) {
    const validId = parseObjectId(id);
    const validUserId = parseObjectId(userId);
    if (!validId || !validUserId) return null;

    const doc = await Skill.findOne({ _id: validId, user_id: validUserId });
    return doc ? doc.toJSON() : null;
  }

  static async findByNameAndUser(name, userId, excludeId = null) {
    const validUserId = parseObjectId(userId);
    const cleanName = String(name || '').trim();
    if (!validUserId || !cleanName) return null;

    const filter = {
      user_id: validUserId,
      name: new RegExp(`^${escapeRegex(cleanName)}$`, 'i'),
    };
    const validExclude = excludeId ? parseObjectId(excludeId) : null;
    if (validExclude) {
      filter._id = { $ne: validExclude };
    }

    const doc = await Skill.findOne(filter);
    return doc ? doc.toJSON() : null;
  }

  static async create({ userId, name, category, proficiencyLevel = 'Beginner', progress = 0 }) {
    const cleanName = String(name || '').trim();
    const cleanCategory = String(category || '').trim();
    const cleanLevel = ['Beginner', 'Intermediate', 'Advanced'].includes(proficiencyLevel)
      ? proficiencyLevel
      : 'Beginner';
    const cleanProgress = Math.max(0, Math.min(100, Number.parseInt(progress, 10) || 0));

    const doc = await Skill.create({
      user_id: userId,
      name: cleanName,
      category: cleanCategory,
      proficiency_level: cleanLevel,
      progress: cleanProgress,
    });

    return doc.toJSON();
  }

  static async update(id, userId, updates) {
    const validId = parseObjectId(id);
    const validUserId = parseObjectId(userId);
    if (!validId || !validUserId) return null;

    const existing = await this.findByIdAndUser(validId, validUserId);
    if (!existing) return null;

    const newName = updates.name !== undefined ? String(updates.name).trim() : existing.name;
    const newCategory =
      updates.category !== undefined ? String(updates.category).trim() : existing.category;
    const newLevel =
      updates.proficiency_level !== undefined &&
      ['Beginner', 'Intermediate', 'Advanced'].includes(updates.proficiency_level)
        ? updates.proficiency_level
        : existing.proficiency_level;
    const newProgress =
      updates.progress !== undefined
        ? Math.max(0, Math.min(100, Number.parseInt(updates.progress, 10) || 0))
        : existing.progress;

    const updated = await Skill.findOneAndUpdate(
      { _id: validId, user_id: validUserId },
      {
        $set: {
          name: newName,
          category: newCategory,
          proficiency_level: newLevel,
          progress: newProgress,
        },
      },
      { new: true, runValidators: true }
    );

    return updated ? updated.toJSON() : null;
  }

  static async delete(id, userId) {
    const validId = parseObjectId(id);
    const validUserId = parseObjectId(userId);
    if (!validId || !validUserId) return false;

    const result = await Skill.deleteOne({ _id: validId, user_id: validUserId });
    return result.deletedCount > 0;
  }

  static async getStats(userId) {
    const skills = await this.findByUserId(userId);
    const total = skills.length;
    const averageProgress =
      total > 0
        ? Math.round(skills.reduce((sum, s) => sum + (Number(s.progress) || 0), 0) / total)
        : 0;

    const categoryMap = {};
    skills.forEach((s) => {
      categoryMap[s.category] = (categoryMap[s.category] || 0) + 1;
    });

    return {
      total,
      averageProgress,
      categories: categoryMap,
    };
  }
}

module.exports = SkillModel;
