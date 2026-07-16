const db = require("./connection");
const bedsRepo = require("../repositories/beds.repository");

const DEFAULT_BEDS = [
  { slug: "deep-work", label: "Deep work" },
  { slug: "admin", label: "Admin" },
  { slug: "learning", label: "Learning" },
];

const DEFAULT_TASKS = [
  { title: "Design the tasks & beds schema", bed: "deep-work", done: 1 },
  { title: "Write the migration script", bed: "deep-work", done: 1 },
  { title: "Wire up parameterized queries", bed: "deep-work", done: 0 },
  { title: "Add foreign key + check constraints", bed: "deep-work", done: 0 },
  { title: "Document the schema in the README", bed: "admin", done: 0 },
  { title: "Read up on SQL injection defenses", bed: "learning", done: 0 },
];

function seed() {
  const insertBed = db.prepare("INSERT OR IGNORE INTO beds (slug, label) VALUES (?, ?)");
  const seedBeds = db.transaction((beds) => {
    for (const bed of beds) insertBed.run(bed.slug, bed.label);
  });
  seedBeds(DEFAULT_BEDS);

  const { count } = db.prepare("SELECT COUNT(*) AS count FROM tasks").get();
  if (count === 0) {
    const insertTask = db.prepare("INSERT INTO tasks (title, bed_id, done) VALUES (?, ?, ?)");
    const seedTasks = db.transaction((tasks) => {
      for (const t of tasks) {
        const bed = bedsRepo.getBySlug(t.bed);
        insertTask.run(t.title, bed.id, t.done);
      }
    });
    seedTasks(DEFAULT_TASKS);
    console.log(`Seeded ${DEFAULT_TASKS.length} tasks across ${DEFAULT_BEDS.length} beds.`);
  } else {
    console.log(`Tasks table already has ${count} row(s) — skipped task seeding.`);
  }
}

// Runnable directly: `npm run db:seed`
if (require.main === module) {
  seed();
}

module.exports = seed;
