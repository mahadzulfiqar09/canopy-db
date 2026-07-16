const bedsRepo = require("../repositories/beds.repository");
const ApiError = require("../utils/ApiError");

/**
 * The Gatekeeper Rule: never trust the client. Every write request is
 * checked for shape and referential validity *before* it reaches the
 * database — a friendly 400 here beats a raw SQLite constraint error.
 * (The database still enforces the same rules independently — see
 * schema.sql and errorHandler.js — so this is a second layer, not the
 * only one.)
 */
function resolveBedOrError(bedSlug, errors) {
  const bed = bedsRepo.getBySlug(bedSlug);
  if (!bed) {
    const valid = bedsRepo.getAll().map((b) => b.slug).join(", ");
    errors.push(`\`bed\` must be one of: ${valid}.`);
    return undefined;
  }
  return bed;
}

function validateCreate(req, res, next) {
  const { title, bed } = req.body || {};
  const errors = [];

  if (typeof title !== "string" || title.trim().length === 0) {
    errors.push("`title` is required and must be a non-empty string.");
  } else if (title.trim().length > 140) {
    errors.push("`title` must be 140 characters or fewer.");
  }

  let bedRow;
  if (bed !== undefined) {
    bedRow = resolveBedOrError(bed, errors);
  } else {
    bedRow = bedsRepo.getAll()[0];
    if (!bedRow) errors.push("No beds exist yet — run `npm run db:seed` first.");
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest("Validation failed.", errors));
  }

  req.body.title = title.trim();
  req.validatedBedId = bedRow.id;
  next();
}

function validateUpdate(req, res, next) {
  const { title, bed, done } = req.body || {};
  const errors = [];

  if (title !== undefined) {
    if (typeof title !== "string" || title.trim().length === 0) {
      errors.push("`title`, if provided, must be a non-empty string.");
    } else if (title.trim().length > 140) {
      errors.push("`title` must be 140 characters or fewer.");
    }
  }

  let bedRow;
  if (bed !== undefined) {
    bedRow = resolveBedOrError(bed, errors);
  }

  if (done !== undefined && typeof done !== "boolean") {
    errors.push("`done`, if provided, must be a boolean.");
  }

  if (Object.keys(req.body || {}).length === 0) {
    errors.push("Request body must include at least one field to update.");
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest("Validation failed.", errors));
  }

  if (title !== undefined) req.body.title = title.trim();
  if (bedRow) req.validatedBedId = bedRow.id;
  next();
}

module.exports = { validateCreate, validateUpdate };
