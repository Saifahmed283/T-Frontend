import { fieldErrors as extractFieldErrors, messageForError } from "../messages"

/** Helpers shared by every screen that renders an API failure. */
export const errorApi = {
  /** Get a user-friendly error message from any caught error. */
  errorMessage: (err: unknown, fallback?: string) => {
    const { message } = messageForError(err)
    return fallback ?? message
  },

  /** Extract field-level validation errors from a VALIDATION_ERROR. */
  fieldErrors: (err: unknown) => extractFieldErrors(err),
}
