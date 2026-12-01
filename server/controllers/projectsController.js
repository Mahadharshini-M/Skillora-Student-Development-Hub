const { validationResult } = require('express-validator');
const ProjectModel = require('../models/projectModel');
const UserModel = require('../models/userModel');
const { getDbStatus } = require('../config/db');

/**
 * Retrieve all projects for the authenticated student
 * GET /api/projects
 */
async function getProjects(req, res, next) {
  try {
    const dbStatus = getDbStatus();
    if (!dbStatus.connected) {
      return res.status(503).json({
        success: false,
        message: 'Database service is temporarily unavailable.',
      });
    }

    const projects = await ProjectModel.findByUserId(req.user.id);

    return res.status(200).json({
      success: true,
      count: projects.length,
      projects,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Add a new project
 * POST /api/projects
 */
async function addProject(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array().map(err => ({
          field: err.path,
          message: err.msg,
        })),
      });
    }

    const dbStatus = getDbStatus();
    if (!dbStatus.connected) {
      return res.status(503).json({
        success: false,
        message: 'Database service is temporarily unavailable.',
      });
    }

    const {
      title,
      description,
      technologies,
      project_url,
      github_url,
      status,
    } = req.body;

    const newProject = await ProjectModel.create({
      userId: req.user.id,
      title,
      description,
      technologies,
      projectUrl: project_url,
      githubUrl: github_url,
      status,
    });

    return res.status(201).json({
      success: true,
      message: 'Project added successfully!',
      project: newProject,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update an existing project
 * PUT /api/projects/:id
 */
async function updateProject(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array().map(err => ({
          field: err.path,
          message: err.msg,
        })),
      });
    }

    const dbStatus = getDbStatus();
    if (!dbStatus.connected) {
      return res.status(503).json({
        success: false,
        message: 'Database service is temporarily unavailable.',
      });
    }

    const projectId = parseInt(req.params.id, 10);
    if (!projectId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid project ID provided.',
      });
    }

    // Verify ownership: project must exist and belong strictly to authenticated student
    const existing = await ProjectModel.findByIdAndUser(projectId, req.user.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Project not found or you do not have permission to modify it.',
      });
    }

    const {
      title,
      description,
      technologies,
      project_url,
      github_url,
      status,
    } = req.body;

    const updatedProject = await ProjectModel.update(projectId, req.user.id, {
      title,
      description,
      technologies,
      project_url,
      github_url,
      status,
    });

    return res.status(200).json({
      success: true,
      message: 'Project updated successfully!',
      project: updatedProject,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Delete a project
 * DELETE /api/projects/:id
 */
async function deleteProject(req, res, next) {
  try {
    const dbStatus = getDbStatus();
    if (!dbStatus.connected) {
      return res.status(503).json({
        success: false,
        message: 'Database service is temporarily unavailable.',
      });
    }

    const projectId = parseInt(req.params.id, 10);
    if (!projectId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid project ID provided.',
      });
    }

    // Verify ownership: project must exist and belong strictly to authenticated student
    const existing = await ProjectModel.findByIdAndUser(projectId, req.user.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Project not found or you do not have permission to delete it.',
      });
    }

    await ProjectModel.delete(projectId, req.user.id);

    return res.status(200).json({
      success: true,
      message: `Project "${existing.title}" deleted successfully.`,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Retrieve public projects for a student's public showcase
 * GET /api/projects/public/:studentId
 */
async function getPublicProjects(req, res, next) {
  try {
    const dbStatus = getDbStatus();
    if (!dbStatus.connected) {
      return res.status(503).json({
        success: false,
        message: 'Database service is temporarily unavailable.',
      });
    }

    const studentId = parseInt(req.params.studentId, 10);
    if (!studentId || isNaN(studentId) || studentId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'A valid student ID is required.',
      });
    }

    const userStatus = await UserModel.findPublicStatus(studentId);
    if (!userStatus) {
      return res.status(404).json({
        success: false,
        message: 'Student profile not found.',
      });
    }
    if (!userStatus.is_public) {
      return res.status(403).json({
        success: false,
        message: 'This student profile is private.',
      });
    }

    const projects = await ProjectModel.getPublicProjects(studentId);

    return res.status(200).json({
      success: true,
      count: projects.length,
      projects,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getProjects,
  addProject,
  updateProject,
  deleteProject,
  getPublicProjects,
};
