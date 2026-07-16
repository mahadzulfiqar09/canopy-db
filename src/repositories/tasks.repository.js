const db = require("../db/connection");

/**
 * Every query in this file uses `?` placeholders and passes values as bound
 * parameters, never string concatenation. Values are handed to SQLite as
 * data, never as executable SQL — this is what actually prevents SQL
 * injection, not input filtering.
 */

const SELECT_BASE = `
  SELECT
    tasks.id          AS id,
    tasks.title       AS title,
    tasks.done        AS done,
    tasks.created_at  AS createdAt,
    beds.slug         AS bed,
    beds.label        AS bedLabel
  FROM tasks
  JOIN beds ON beds.id = tasks.bed_id
`;

const getByIdStmt = db.prepare(`${SELECT_BASE} WHERE tasks.id = ?`);
const insertStmt = db.prepare("INSERT INTO tasks (title, bed_id) VALUES (?, ?)");
const deleteStmt = db.prepare("DELETE FROM tasks WHERE id = ?");

function mapRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    bed: row.bed,
    bedLabel: row.bedLabel,
    done: Boolean(row.done),
    createdAt: row.createdAt,
  };
}

function getAll({ bedSlug, done } = {}) {
  let sql = SELECT_BASE;
  const clauses = [];
  const params = [];

  if (bedSlug) {
    clauses.push("beds.slug = ?");
    params.push(bedSlug);
  }
  if (done !== undefined) {
    clauses.push("tasks.done = ?");
    params.push(done ? 1 : 0);
  }
  if (clauses.length > 0) sql += " WHERE " + clauses.join(" AND ");
  sql += " ORDER BY tasks.created_at DESC, tasks.id DESC";

  return db.prepare(sql).all(...params).map(mapRow);
}

function getById(id) {
  return mapRow(getByIdStmt.get(id));
}

function create({ title, bedId }) {
  const info = insertStmt.run(title, bedId);
  return getById(info.lastInsertRowid);
}

function update(id, patch) {
  const existing = getByIdStmt.get(id);
  if (!existing) return null;

  const fields = [];
  const params = [];

  if (patch.title !== undefined) {
    fields.push("title = ?");
    params.push(patch.title);
  }
  if (patch.bedId !== undefined) {
    fields.push("bed_id = ?");
    params.push(patch.bedId);
  }
  if (patch.done !== undefined) {
    fields.push("done = ?");
    params.push(patch.done ? 1 : 0);
  }

  if (fields.length === 0) return mapRow(existing);

  params.push(id);
  db.prepare(`UPDATE tasks SET ${fields.join(", ")} WHERE id = ?`).run(...params);
  return getById(id);
}

function remove(id) {
  const info = deleteStmt.run(id);
  return info.changes > 0;
}

module.exports = { getAll, getById, create, update, remove };
