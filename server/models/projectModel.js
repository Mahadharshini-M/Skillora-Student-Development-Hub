const Project = require('./mongoose/Project');
const { parseObjectId } = require('../utils/controllerHelpers');

/**
 * Project Model - MongoDB/Mongoose operations for student projects
 */
class ProjectModel {
  static async findByUserId(userId) {
    const validUserId = parseObjectId(userId);
    if (!validUserId) return [];

    const docs = await Project.find({ user_id: validUserId }).sort({ updated_at: -1, _id: -1 });
    return docs.map((doc) => doc.toJSON());
  }

  static async findByIdAndUser(id, userId) {
    const validId = parseObjectId(id);
    const validUserId = parseObjectId(userId);
    if (!validId || !validUserId) return null;

    const doc = await Project.findOne({ _id: validId, user_id: validUserId });
    return doc ? doc.toJSON() : null;
  }

  static async create({
    userId,
    title,
    description = '',
    technologies = '',
    projectUrl = null,
    githubUrl = null,
    status = 'In Progress',
  }) {
    const cleanTitle = String(title || '').trim();
    const cleanDesc = description && String(description).trim() ? String(description).trim() : null;
    const cleanTech = technologies && String(technologies).trim() ? String(technologies).trim() : null;
    const cleanProjectUrl =
      projectUrl && String(projectUrl).trim() ? String(projectUrl).trim() : null;
    const cleanGithubUrl =
      githubUrl && String(githubUrl).trim() ? String(githubUrl).trim() : null;
    const cleanStatus = ['In Progress', 'Completed', 'Planned'].includes(status)
      ? status
      : 'In Progress';

    const doc = await Project.create({
      user_id: userId,
      title: cleanTitle,
      description: cleanDesc,
      technologies: cleanTech,
      project_url: cleanProjectUrl,
      github_url: cleanGithubUrl,
      status: cleanStatus,
    });

    return doc.toJSON();
  }

  static async update(id, userId, updates) {
    const validId = parseObjectId(id);
    const validUserId = parseObjectId(userId);
    if (!validId || !validUserId) return null;

    const existing = await this.findByIdAndUser(validId, validUserId);
    if (!existing) return null;

    const newTitle = updates.title !== undefined ? String(updates.title).trim() : existing.title;
    const newDesc =
      updates.description !== undefined
        ? updates.description && String(updates.description).trim()
          ? String(updates.description).trim()
          : null
        : existing.description;
    const newTech =
      updates.technologies !== undefined
        ? updates.technologies && String(updates.technologies).trim()
          ? String(updates.technologies).trim()
          : null
        : existing.technologies;
    const newProjectUrl =
      updates.project_url !== undefined
        ? updates.project_url && String(updates.project_url).trim()
          ? String(updates.project_url).trim()
          : null
        : existing.project_url;
    const newGithubUrl =
      updates.github_url !== undefined
        ? updates.github_url && String(updates.github_url).trim()
          ? String(updates.github_url).trim()
          : null
        : existing.github_url;
    const newStatus =
      updates.status !== undefined &&
      ['In Progress', 'Completed', 'Planned'].includes(updates.status)
        ? updates.status
        : existing.status;

    const updated = await Project.findOneAndUpdate(
      { _id: validId, user_id: validUserId },
      {
        $set: {
          title: newTitle,
          description: newDesc,
          technologies: newTech,
          project_url: newProjectUrl,
          github_url: newGithubUrl,
          status: newStatus,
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

    const result = await Project.deleteOne({ _id: validId, user_id: validUserId });
    return result.deletedCount > 0;
  }

  static async getPublicProjects(userId) {
    const validUserId = parseObjectId(userId);
    if (!validUserId) return [];

    const docs = await Project.find({ user_id: validUserId })
      .select('title description technologies project_url github_url status updated_at')
      .sort({ updated_at: -1, _id: -1 });
    return docs.map((doc) => doc.toJSON());
  }
}

module.exports = ProjectModel;
