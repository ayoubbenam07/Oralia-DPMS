import { z } from 'zod';

/**
 * Zod request body validation middleware.
 * Strips unknown properties when schemas are strict or object-defined.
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
    return next();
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
    return next();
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
    return next();
  };
}

export const uuidParam = (paramName = 'id') =>
  validateParams(z.object({ [paramName]: z.string().uuid(`Invalid ${paramName}`) }));
