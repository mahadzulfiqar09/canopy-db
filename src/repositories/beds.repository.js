const db = require("../db/connection");

const getAllStmt = db.prepare("SELECT id, slug, label FROM beds ORDER BY id");
const getBySlugStmt = db.prepare("SELECT id, slug, label FROM beds WHERE slug = ?");
const getByIdStmt = db.prepare("SELECT id, slug, label FROM beds WHERE id = ?");
const countTasksStmt = db.prepare("SELECT COUNT(*) AS count FROM tasks WHERE bed_id = ?");

function getAll() {
  return getAllStmt.all();
}

function getBySlug(slug) {
  return getBySlugStmt.get(slug) || null;
}

function getById(id) {
  return getByIdStmt.get(id) || null;
}

function taskCount(bedId) {
  return countTasksStmt.get(bedId).count;
}

module.exports = { getAll, getBySlug, getById, taskCount };
