import { HttpErrorResponse } from '@angular/common/http';

export const apiErrorMessage = (error: unknown, fallback: string): string => {
  if (error instanceof HttpErrorResponse) {
    const message = error.error?.message;
    if (typeof message === 'string' && message.trim()) return message;
  }
  return fallback;
};
