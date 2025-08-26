import { BaseError } from './base-error';

export class AuthorizationError extends BaseError {
  constructor(message: string = 'Permission denied') {
    super(message, 403);
  }
}
