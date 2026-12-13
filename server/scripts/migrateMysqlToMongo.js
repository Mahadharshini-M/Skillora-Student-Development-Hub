const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../.env') });

const { initDatabase, getPool } = require('../config/db');
const { connectMongoDB, mongoose } = require('../config/mongodb');
const {
  User,
  Skill,
  Project,
  Certificate,
  Achievement,
  Resume,
  Mission,
} = require('../models/mongoose');

const BATCH_SIZE = 25;

async function insertValidatedInBatches(Model, docs) {
  let inserted = 0;
  for (let i = 0; i < docs.length; i += BATCH_SIZE) {
    const chunk = docs.slice(i, i + BATCH_SIZE);
    for (const payload of chunk) {
      await new Model(payload).validate();
    }
    const result = await Model.insertMany(chunk, { ordered: true, timestamps: false });
    inserted += result.length;
  }
  return inserted;
}

async function main() {
  let pool = null;

  try {
    console.log('[Stage 5 Migration] Connecting to MySQL and MongoDB Atlas...');
    pool = await initDatabase();
    if (!pool) {
      throw new Error('Could not connect to source MySQL database.');
    }

    const mongoConn = await connectMongoDB();
    if (!mongoConn) {
      throw new Error('Could not connect to target MongoDB Atlas database.');
    }

    const allCollections = [
      ['users', User],
      ['skills', Skill],
      ['projects', Project],
      ['certificates', Certificate],
      ['achievements', Achievement],
      ['resumes', Resume],
      ['missions', Mission],
    ];

    // Ensure indexes exist cleanly before inserting documents
    await Promise.all(allCollections.map(([, Model]) => Model.createIndexes()));

    // Safety guard: refuse to proceed if unrelated non-migrated documents exist
    for (const [name, Model] of allCollections) {
      const nonMigratedCount = await Model.countDocuments({ legacy_id: { $exists: false } });
      if (nonMigratedCount > 0) {
        throw new Error(
          `Safety abort: Collection "${name}" already contains ${nonMigratedCount} non-migrated document(s) without legacy_id.`
        );
      }
    }

    const summary = {};

    // 1. Migrate Users first to establish legacy_id -> Mongo ObjectId map
    const [mysqlUsers] = await pool.query('SELECT * FROM users ORDER BY id ASC');
    const existingUsers = await User.find({ legacy_id: { $exists: true } })
      .select('_id legacy_id email')
      .lean();
    const userByLegacyId = new Map(existingUsers.map((u) => [Number(u.legacy_id), u._id]));
    const userByEmail = new Map(existingUsers.map((u) => [String(u.email).toLowerCase(), u._id]));

    const usersToInsert = [];
    let skippedUsers = 0;

    for (const row of mysqlUsers) {
      const cleanEmail = String(row.email || '').trim().toLowerCase();
      if (userByLegacyId.has(row.id) || userByEmail.has(cleanEmail)) {
        skippedUsers += 1;
        continue;
      }
      usersToInsert.push({
        legacy_id: row.id,
        name: row.name,
        email: cleanEmail,
        password: row.password, // Exact existing bcrypt hash preserved
        department: row.department ?? 'Information Technology',
        college: row.college ?? 'Skillora Academy',
        bio: row.bio ?? null,
        avatar_initials: row.avatar_initials ?? 'ST',
        profile_picture: row.profile_picture ?? null,
        is_public: Boolean(row.is_public),
        graduation_year: row.graduation_year ?? null,
        created_at: row.created_at,
        updated_at: row.updated_at,
      });
    }

    const insertedUsers = await insertValidatedInBatches(User, usersToInsert);

    // Reload complete user mapping after inserts
    const allMigratedUsers = await User.find({ legacy_id: { $exists: true } })
      .select('_id legacy_id')
      .lean();
    const userIdMap = new Map(allMigratedUsers.map((u) => [Number(u.legacy_id), u._id]));

    summary.users = {
      source: mysqlUsers.length,
      inserted: insertedUsers,
      skippedExisting: skippedUsers,
      destinationTotal: await User.countDocuments(),
    };

    // 2–7. Child collections migrated strictly in dependency order
    const childSpecs = [
      {
        name: 'skills',
        Model: Skill,
        mapRow: (row, ownerObjectId) => ({
          legacy_id: row.id,
          user_id: ownerObjectId,
          name: row.name,
          category: row.category,
          proficiency_level: row.proficiency_level ?? 'Beginner',
          progress: row.progress ?? 0,
          created_at: row.created_at,
          updated_at: row.updated_at,
        }),
      },
      {
        name: 'projects',
        Model: Project,
        mapRow: (row, ownerObjectId) => ({
          legacy_id: row.id,
          user_id: ownerObjectId,
          title: row.title,
          description: row.description ?? null,
          technologies: row.technologies ?? null,
          project_url: row.project_url ?? null,
          github_url: row.github_url ?? null,
          status: row.status ?? 'In Progress',
          created_at: row.created_at,
          updated_at: row.updated_at,
        }),
      },
      {
        name: 'certificates',
        Model: Certificate,
        mapRow: (row, ownerObjectId) => ({
          legacy_id: row.id,
          user_id: ownerObjectId,
          title: row.title,
          issuing_organization: row.issuing_organization,
          issue_date: row.issue_date,
          credential_id: row.credential_id ?? null,
          credential_url: row.credential_url ?? null,
          certificate_file: row.certificate_file ?? null,
          created_at: row.created_at,
          updated_at: row.updated_at,
        }),
      },
      {
        name: 'achievements',
        Model: Achievement,
        mapRow: (row, ownerObjectId) => ({
          legacy_id: row.id,
          user_id: ownerObjectId,
          title: row.title,
          description: row.description ?? null,
          category: row.category,
          achievement_date: row.achievement_date,
          issuing_organization: row.issuing_organization ?? null,
          credential_url: row.credential_url ?? null,
          created_at: row.created_at,
          updated_at: row.updated_at,
        }),
      },
      {
        name: 'resumes',
        Model: Resume,
        mapRow: (row, ownerObjectId) => ({
          legacy_id: row.id,
          user_id: ownerObjectId,
          file_name: row.file_name,
          file_path: row.file_path,
          file_type: row.file_type,
          file_size: row.file_size,
          is_primary: Boolean(row.is_primary),
          created_at: row.created_at,
          updated_at: row.updated_at,
        }),
      },
      {
        name: 'missions',
        Model: Mission,
        mapRow: (row, ownerObjectId) => ({
          legacy_id: row.id,
          user_id: ownerObjectId,
          title: row.title,
          is_completed: Boolean(row.is_completed),
          created_at: row.created_at,
          updated_at: row.updated_at,
        }),
      },
    ];

    for (const spec of childSpecs) {
      const [rows] = await pool.query(`SELECT * FROM ${spec.name} ORDER BY id ASC`);
      const existingDocs = await spec.Model.find({ legacy_id: { $exists: true } })
        .select('legacy_id')
        .lean();
      const existingSet = new Set(existingDocs.map((d) => Number(d.legacy_id)));

      const toInsert = [];
      let skipped = 0;

      for (const row of rows) {
        if (existingSet.has(row.id)) {
          skipped += 1;
          continue;
        }
        const ownerObjectId = userIdMap.get(Number(row.user_id));
        if (!ownerObjectId) {
          throw new Error(
            `Orphan record abort: "${spec.name}" id=${row.id} references missing user_id=${row.user_id}.`
          );
        }
        toInsert.push(spec.mapRow(row, ownerObjectId));
      }

      const inserted = await insertValidatedInBatches(spec.Model, toInsert);
      summary[spec.name] = {
        source: rows.length,
        inserted,
        skippedExisting: skipped,
        destinationTotal: await spec.Model.countDocuments(),
      };
    }

    console.log('[Stage 5 Migration] Completed successfully.');
    console.log(JSON.stringify(summary, null, 2));
  } finally {
    const activePool = pool || getPool();
    if (activePool) {
      await activePool.end().catch(() => {});
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect().catch(() => {});
    }
  }
}

main().catch((err) => {
  console.error('[Stage 5 Migration Error]', err.message);
  process.exit(1);
});
