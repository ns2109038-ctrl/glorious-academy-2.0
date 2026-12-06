/**
 * Utility wrapper to catch errors in async route handlers and forward them to Express next().
 */
export const wrap = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * Global Express error handling middleware.
 */
export function errorHandler(err, req, res, next) {
  console.error("Global Error Caught:", err);
  res.status(err.status || 500).json({
    message: err.message || "Internal server error",
    error: process.env.NODE_ENV === "development" ? err.stack : undefined
  });
}
