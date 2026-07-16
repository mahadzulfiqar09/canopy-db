const bedsRepo = require("../repositories/beds.repository");
const ApiError = require("../utils/ApiError");

/**
 * GET /api/beds
 */
function listBeds(req, res) {
  const beds = bedsRepo.getAll().map((bed) => ({
    ...bed,
    taskCount: bedsRepo.taskCount(bed.id),
  }));
  res.status(200).json({ count: beds.length, beds });
}

/**
 * GET /api/beds/:slug
 */
function getBed(req, res, next) {
  const bed = bedsRepo.getBySlug(req.params.slug);
  if (!bed) return next(ApiError.notFound(`No bed with slug "${req.params.slug}".`));
  res.status(200).json({ bed: { ...bed, taskCount: bedsRepo.taskCount(bed.id) } });
}

module.exports = { listBeds, getBed };
