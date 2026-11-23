/**
 * Zod request body validation middleware.
 * 
 * Usage: validate(zodSchema)
 * Validates req.body against the provided Zod schema.
 * Returns 400 with detailed error messages on validation failure.
 */
export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return res.status(400).json({ error: 'Validation failed', details: errors });
    }
    req.body = result.data;
    next();
  };
}

/**
 * Validates req.query against a Zod schema.
 */
export function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return res.status(400).json({ error: 'Invalid query parameters', details: errors });
    }
    req.validatedQuery = result.data;
    try {
      Object.assign(req.query, result.data);
    } catch {
      // Ignore if properties are getter-only in Express 5
    }
    next();
  };
}

/**
 * Validates req.params against a Zod schema.
 */
export function validateParams(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return res.status(400).json({ error: 'Invalid path parameters', details: errors });
    }
    req.validatedParams = result.data;
    try {
      Object.assign(req.params, result.data);
    } catch {
      // Ignore if properties are getter-only in Express 5
    }
    next();
  };
}
