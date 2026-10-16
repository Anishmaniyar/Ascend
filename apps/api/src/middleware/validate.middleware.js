import { logger } from "../shared/logger/logger.js";

const validate = (schema) => {
  return (req, res, next) => {
    try {
      const validatedData = schema.parse({
        body: req.body,
        params: req.params,
        query: req.query,
      });

      if (validatedData.body !== undefined) req.body = validatedData.body;
      if (validatedData.params) req.params = validatedData.params;
      if (validatedData.query) req.query = validatedData.query;

      next();
    } catch (error) {
      // Boundary log: validation failures bypass error.middleware (direct 400),
      // so log here. Truncate to field names only — never log raw body values.
      const errors = (error.issues || []).map((err) => ({
        field: err.path.join("."),
        message: err.message,
      }));
      logger.warn(
        {
          event: "request.validation_failed",
          requestId: res.locals?.requestId,
          method: req.method,
          route: req.originalUrl,
          errors: errors.slice(0, 10),
        },
        "REQUEST VALIDATION FAILED",
      );
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors,
      });
    }
  };
};

export default validate;
