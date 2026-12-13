const StudentModel = require('../models/studentModel');
const {
  sendValidationErrorIfAny,
  sendDbUnavailableIfNeeded,
  parseObjectId,
} = require('../utils/controllerHelpers');

/**
 * Retrieve public student directory with optional search, filters & pagination.
 * GET /api/students
 */
async function getStudentsDirectory(req, res, next) {
  try {
    if (sendValidationErrorIfAny(req, res)) return;
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const { search, department, skill, graduation_year, page, limit } = req.query;

    const [directoryData, stats] = await Promise.all([
      StudentModel.findPublicStudents({
        search,
        department,
        skill,
        graduationYear: graduation_year,
        page,
        limit,
      }),
      StudentModel.getDirectoryStats(),
    ]);

    return res.status(200).json({
      success: true,
      count: directoryData.students.length,
      students: directoryData.students,
      pagination: directoryData.pagination,
      stats,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Retrieve a single student's public portfolio by ID.
 * Enforces is_public visibility and exposes only permitted public fields.
 * GET /api/students/:id
 */
async function getPublicStudentProfile(req, res, next) {
  try {
    if (sendValidationErrorIfAny(req, res)) return;
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const studentId = parseObjectId(req.params.id);
    if (!studentId) {
      return res.status(400).json({
        success: false,
        message: 'A valid student ID is required.',
      });
    }

    const result = await StudentModel.findPublicProfileById(studentId);

    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Student profile not found.',
      });
    }

    if (result.hidden) {
      return res.status(403).json({
        success: false,
        message: 'This student profile is private.',
      });
    }

    return res.status(200).json({
      success: true,
      student: result.student,
      skills: result.skills,
      projects: result.projects,
      certificates: result.certificates,
      achievements: result.achievements,
      counts: result.counts,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getStudentsDirectory,
  getPublicStudentProfile,
};
