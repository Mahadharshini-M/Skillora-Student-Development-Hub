const User = require('./mongoose/User');
const { parseObjectId } = require('../utils/controllerHelpers');

/**
 * User Model - MongoDB/Mongoose operations for users collection
 */
class UserModel {
  /**
   * Find a user by email address (includes password hash for auth verification only)
   * @param {string} email
   * @returns {Promise<object|null>}
   */
  static async findByEmail(email) {
    const cleanEmail = String(email || '').toLowerCase().trim();
    if (!cleanEmail) return null;

    const doc = await User.findOne({ email: cleanEmail }).select('+password');
    if (!doc) return null;

    const safe = doc.toJSON();
    return {
      ...safe,
      password: doc.password,
    };
  }

  /**
   * Find a user by MongoDB ObjectId (password excluded)
   * @param {string} id
   * @returns {Promise<object|null>}
   */
  static async findById(id) {
    const validId = parseObjectId(id);
    if (!validId) return null;

    const doc = await User.findById(validId);
    return doc ? doc.toJSON() : null;
  }

  /**
   * Check whether a user exists and whether their profile is public
   * @param {string} id
   * @returns {Promise<{id: string, is_public: boolean}|null>}
   */
  static async findPublicStatus(id) {
    const validId = parseObjectId(id);
    if (!validId) return null;

    const doc = await User.findById(validId).select('is_public');
    if (!doc) return null;
    return {
      id: doc._id.toString(),
      is_public: doc.is_public !== undefined ? Boolean(doc.is_public) : true,
    };
  }

  /**
   * Update student profile information
   * @param {string} id
   * @param {object} profileData
   * @returns {Promise<object|null>} Updated user record
   */
  static async updateProfile(
    id,
    { name, department, college, bio, avatarInitials, isPublic, graduationYear }
  ) {
    const validId = parseObjectId(id);
    if (!validId) return null;

    const cleanName = String(name || '').trim();
    const userDept =
      department !== undefined ? String(department).trim() : 'Information Technology';
    const userCollege =
      college !== undefined ? String(college).trim() : 'Skillora Academy';
    const userBio = bio !== undefined ? (bio ? String(bio).trim() : null) : null;
    const initials =
      avatarInitials ||
      cleanName
        .split(/\s+/)
        .slice(0, 2)
        .map((n) => n[0] || '')
        .join('')
        .toUpperCase() ||
      'ST';

    const updates = {
      name: cleanName,
      department: userDept,
      college: userCollege,
      bio: userBio,
      avatar_initials: initials,
    };

    if (isPublic !== undefined) {
      updates.is_public = Boolean(isPublic);
    }

    if (graduationYear !== undefined) {
      updates.graduation_year =
        graduationYear === null || graduationYear === ''
          ? null
          : Number.parseInt(graduationYear, 10);
    }

    const updated = await User.findByIdAndUpdate(
      validId,
      { $set: updates },
      { new: true, runValidators: true }
    );

    return updated ? updated.toJSON() : null;
  }

  /**
   * Update student profile picture
   * @param {string} id
   * @param {string} profilePictureUrl
   * @returns {Promise<object|null>} Updated user record
   */
  static async updateAvatar(id, profilePictureUrl) {
    const validId = parseObjectId(id);
    if (!validId) return null;

    const updated = await User.findByIdAndUpdate(
      validId,
      { $set: { profile_picture: profilePictureUrl } },
      { new: true, runValidators: true }
    );

    return updated ? updated.toJSON() : null;
  }

  /**
   * Create a new student user
   * @param {object} userData
   * @returns {Promise<object>} Created user record without password
   */
  static async create({ name, email, password, department, college, avatarInitials }) {
    const cleanEmail = String(email || '').toLowerCase().trim();
    const cleanName = String(name || '').trim();
    const userDept = department ? String(department).trim() : 'Information Technology';
    const userCollege = college ? String(college).trim() : 'Skillora Academy';
    const initials =
      avatarInitials ||
      cleanName
        .split(/\s+/)
        .map((n) => n[0] || '')
        .slice(0, 2)
        .join('')
        .toUpperCase() ||
      'ST';

    const doc = await User.create({
      name: cleanName,
      email: cleanEmail,
      password,
      department: userDept,
      college: userCollege,
      avatar_initials: initials,
    });

    return doc.toJSON();
  }
}

module.exports = UserModel;
