import { Request, Response, NextFunction } from 'express';
import { body, validationResult } from 'express-validator';
import { AppError } from './errorHandler';

export const validate = (schema: any) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    await Promise.all(schema.map((validation: any) => validation.run(req)));
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const errorMessages = errors.array().map((error: any) => ({
        field: error.param,
        message: error.msg,
        value: error.value,
      }));

      return next(new AppError(`Validation failed: ${JSON.stringify(errorMessages)}`, 400));
    }
    next();
  };
};

export const validateObjectId = (param: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const id = req.params[param];

    if (!id || !id.match(/^[0-9a-fA-F]{24}$/)) {
      return next(new AppError(`Invalid ${param}: ${id}`, 400));
    }

    next();
  };
};