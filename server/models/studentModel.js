const User = require('./mongoose/User');
const Skill = require('./mongoose/Skill');
const Project = require('./mongoose/Project');
const Certificate = require('./mongoose/Certificate');
const Achievement = require('./mongoose/Achievement');
const { parseObjectId } = require('../utils/controllerHelpers');

function escapeRegex(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Student Directory & Public Profile Model (MongoDB/Mongoose)
 * Strictly retrieves only public fields for students with is_public = true.
 * Never selects passwords, emails, tokens, private resume paths, or private certificate files.
 */
class StudentModel {
  static async findPublicStudents({
    search = '',
    department = '',
    skill = '',
    graduationYear = '',
    page = 1,
    limit = 12,
  } = {}) {
    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 12));
    const offset = (safePage - 1) * safeLimit;

    const andConditions = [{ is_public: true }];

    const cleanSearch = String(search || '').trim();
    if (cleanSearch) {
      const escaped = escapeRegex(cleanSearch);
      const regex = new RegExp(escaped, 'i');
      const skillOwnerIds = await Skill.distinct('user_id', { name: regex });

      const orConditions = [
        { name: regex },
        { department: regex },
        { college: regex },
        {
          $expr: {
            $regexMatch: {
              input: { $toString: { $ifNull: ['$graduation_year', ''] } },
              regex: escaped,
              options: 'i',
            },
          },
        },
      ];

      if (skillOwnerIds.length > 0) {
        orConditions.push({ _id: { $in: skillOwnerIds } });
      }
      andConditions.push({ $or: orConditions });
    }

    const cleanDept = String(department || '').trim();
    if (
      cleanDept &&
      cleanDept.toLowerCase() !== 'all' &&
      cleanDept.toLowerCase() !== 'all students'
    ) {
      andConditions.push({ department: new RegExp(escapeRegex(cleanDept), 'i') });
    }

    const cleanSkill = String(skill || '').trim();
    if (cleanSkill) {
      const matchedUserIds = await Skill.distinct('user_id', {
        name: new RegExp(escapeRegex(cleanSkill), 'i'),
      });
      andConditions.push({ _id: { $in: matchedUserIds } });
    }

    const parsedYear = Number.parseInt(graduationYear, 10);
    if (parsedYear && parsedYear >= 1990 && parsedYear <= 2100) {
      andConditions.push({ graduation_year: parsedYear });
    }

    const filter = andConditions.length === 1 ? andConditions[0] : { $and: andConditions };

    const [total, studentDocs] = await Promise.all([
      User.countDocuments(filter),
      User.find(filter)
        .select('name department college bio avatar_initials profile_picture graduation_year created_at')
        .sort({ created_at: -1, _id: -1 })
        .skip(offset)
        .limit(safeLimit),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / safeLimit));

    const skillsByUser = {};
    const skillsCountByUser = {};
    const projectsCountByUser = {};
    const achievementsCountByUser = {};

    if (studentDocs.length > 0) {
      const studentObjectIds = studentDocs.map((s) => s._id);

      const [skillRows, projectCounts, achievementCounts] = await Promise.all([
        Skill.find({ user_id: { $in: studentObjectIds } })
          .select('user_id name progress')
          .sort({ progress: -1, _id: -1 })
          .lean(),
        Project.aggregate([
          { $match: { user_id: { $in: studentObjectIds } } },
          { $group: { _id: '$user_id', count: { $sum: 1 } } },
        ]),
        Achievement.aggregate([
          { $match: { user_id: { $in: studentObjectIds } } },
          { $group: { _id: '$user_id', count: { $sum: 1 } } },
        ]),
      ]);

      for (const row of skillRows) {
        const uid = String(row.user_id);
        skillsCountByUser[uid] = (skillsCountByUser[uid] || 0) + 1;
        if (!skillsByUser[uid]) skillsByUser[uid] = [];
        if (skillsByUser[uid].length < 4) {
          skillsByUser[uid].push(row.name);
        }
      }

      for (const row of projectCounts) {
        projectsCountByUser[String(row._id)] = Number(row.count || 0);
      }

      for (const row of achievementCounts) {
        achievementsCountByUser[String(row._id)] = Number(row.count || 0);
      }
    }

    const formattedStudents = studentDocs.map((doc) => {
      const s = doc.toJSON();
      return {
        id: s.id,
        name: s.name,
        department: s.department,
        college: s.college,
        bio: s.bio,
        avatar_initials: s.avatar_initials,
        profile_picture: s.profile_picture,
        graduation_year: s.graduation_year || null,
        created_at: s.created_at,
        projects_count: projectsCountByUser[s.id] || 0,
        achievements_count: achievementsCountByUser[s.id] || 0,
        skills_count: skillsCountByUser[s.id] || 0,
        skills: skillsByUser[s.id] || [],
      };
    });

    return {
      students: formattedStudents,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages,
      },
    };
  }

  static async getDirectoryStats() {
    const publicUsers = await User.find({ is_public: true }).select('_id department').lean();
    const publicUserIds = publicUsers.map((u) => u._id);

    const departmentsSet = new Set(
      publicUsers.map((u) => String(u.department || '').trim()).filter(Boolean)
    );

    const [totalSkills, totalProjects] = publicUserIds.length
      ? await Promise.all([
          Skill.countDocuments({ user_id: { $in: publicUserIds } }),
          Project.countDocuments({ user_id: { $in: publicUserIds } }),
        ])
      : [0, 0];

    return {
      totalStudents: publicUsers.length,
      totalDepartments: departmentsSet.size,
      totalSkills,
      totalProjects,
    };
  }

  static async findPublicProfileById(studentId) {
    const validId = parseObjectId(studentId);
    if (!validId) return null;

    const userDoc = await User.findById(validId).select(
      'name department college bio avatar_initials profile_picture is_public graduation_year created_at'
    );
    if (!userDoc) return null;
    if (!userDoc.is_public) {
      return { hidden: true };
    }

    const studentJson = userDoc.toJSON();
    const student = {
      id: studentJson.id,
      name: studentJson.name,
      department: studentJson.department,
      college: studentJson.college,
      bio: studentJson.bio,
      avatar_initials: studentJson.avatar_initials,
      profile_picture: studentJson.profile_picture,
      graduation_year: studentJson.graduation_year || null,
      created_at: studentJson.created_at,
    };

    const [skillDocs, projectDocs, certDocs, achDocs] = await Promise.all([
      Skill.find({ user_id: validId })
        .select('name category proficiency_level progress')
        .sort({ progress: -1, _id: -1 }),
      Project.find({ user_id: validId })
        .select('title description technologies project_url github_url status created_at')
        .sort({ updated_at: -1, _id: -1 }),
      Certificate.find({ user_id: validId })
        .select('title issuing_organization issue_date credential_id credential_url created_at')
        .sort({ created_at: -1, _id: -1 }),
      Achievement.find({ user_id: validId })
        .select('title description category achievement_date issuing_organization credential_url created_at')
        .sort({ created_at: -1, _id: -1 }),
    ]);

    const skills = skillDocs.map((d) => d.toJSON());
    const projects = projectDocs.map((d) => d.toJSON());
    const certificates = certDocs.map((d) => d.toJSON());
    const achievements = achDocs.map((d) => d.toJSON());

    return {
      hidden: false,
      student,
      skills,
      projects,
      certificates,
      achievements,
      counts: {
        skills: skills.length,
        projects: projects.length,
        certificates: certificates.length,
        achievements: achievements.length,
      },
    };
  }
}

module.exports = StudentModel;
