import { BaseError } from './base-error';

export class ConflictError extends BaseError {
  constructor(message: string = 'Resource already exists') {
    super(message, 409);
  }
}
