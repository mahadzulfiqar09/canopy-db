const tasksRepo = require("../repositories/tasks.repository");
const ApiError = require("../utils/ApiError");

function parseId(rawId, next) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    next(ApiError.badRequest(`\`${rawId}\` is not a valid task id.`));
    return null;
  }
  return id;
}

/**
 * GET /api/tasks
 * Optional query params: ?bed=deep-work  ?done=true
 */
function listTasks(req, res) {
  const { bed, done } = req.query;
  const filters = {};
  if (bed) filters.bedSlug = bed;
  if (done !== undefined) filters.done = done === "true";

  const tasks = tasksRepo.getAll(filters);
  res.status(200).json({ count: tasks.length, tasks });
}

/**
 * GET /api/tasks/:id
 */
function getTask(req, res, next) {
  const id = parseId(req.params.id, next);
  if (id === null) return;

  const task = tasksRepo.getById(id);
  if (!task) return next(ApiError.notFound(`No task with id ${id}.`));
  res.status(200).json({ task });
}

/**
 * POST /api/tasks
 * Body: { title: string, bed?: "deep-work" | "admin" | "learning" }
 */
function createTask(req, res) {
  const task = tasksRepo.create({ title: req.body.title, bedId: req.validatedBedId });
  res.status(201).json({ task });
}

/**
 * PUT /api/tasks/:id
 * Body: any of { title, bed, done }
 */
function updateTask(req, res, next) {
  const id = parseId(req.params.id, next);
  if (id === null) return;

  const existing = tasksRepo.getById(id);
  if (!existing) return next(ApiError.notFound(`No task with id ${id}.`));

  const patch = {};
  if (req.body.title !== undefined) patch.title = req.body.title;
  if (req.validatedBedId !== undefined) patch.bedId = req.validatedBedId;
  if (req.body.done !== undefined) patch.done = req.body.done;

  const task = tasksRepo.update(id, patch);
  res.status(200).json({ task });
}

/**
 * DELETE /api/tasks/:id
 */
function deleteTask(req, res, next) {
  const id = parseId(req.params.id, next);
  if (id === null) return;

  const existing = tasksRepo.getById(id);
  if (!existing) return next(ApiError.notFound(`No task with id ${id}.`));

  tasksRepo.remove(id);
  res.status(204).send();
}

module.exports = { listTasks, getTask, createTask, updateTask, deleteTask };
