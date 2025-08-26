import { BaseError } from './base-error';

export class ValidationError extends BaseError {
  constructor(message: string = 'Invalid input') {
    super(message, 400);
  }
}
