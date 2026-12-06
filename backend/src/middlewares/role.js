/**
 * Role-based authorization middleware (STUDENT, TEACHER, ADMIN).
 */
export function role(...roles) {
  return (req, res, next) => {
    if (!req.auth || !roles.includes(req.auth.role)) {
      return res.status(403).json({ message: "Forbidden: You do not have permission to access this resource" });
    }
    next();
  };
}
