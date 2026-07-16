const ApiError = require("../utils/ApiError");

function notFoundHandler(req, res, next) {
  next(ApiError.notFound(`No route matches ${req.method} ${req.originalUrl}.`));
}

/**
 * Translates a raw SQLite constraint failure into a friendly ApiError.
 * These should be rare — validateTask.js checks everything up front — but
 * the database is the final source of truth, and a constraint can still
 * fire (e.g. a race between two requests). Never let a raw driver error
 * reach the client.
 */
function translateSqliteError(err) {
  if (err && err.code === "SQLITE_CONSTRAINT_FOREIGNKEY") {
    return ApiError.badRequest("That bed does not exist.");
  }
  if (err && err.code === "SQLITE_CONSTRAINT_UNIQUE") {
    return ApiError.conflict("That value must be unique.");
  }
  if (err && err.code === "SQLITE_CONSTRAINT_CHECK") {
    return ApiError.badRequest("The data violates a database constraint.");
  }
  return null;
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const translated = translateSqliteError(err);
  const finalErr = translated || err;

  const statusCode = finalErr.statusCode || 500;
  const isServerError = statusCode >= 500;

  if (isServerError) {
    console.error(`[${new Date().toISOString()}]`, err);
  }

  res.status(statusCode).json({
    error: {
      status: statusCode,
      message: isServerError ? "Something went wrong on our end." : finalErr.message,
      details: finalErr.details || undefined,
    },
  });
}

module.exports = { notFoundHandler, errorHandler };
