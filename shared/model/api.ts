/** Shapes of API responses that aren't plain entities. */

export type ApiIssue = { path: string; message: string }

/** Body of every non-2xx JSON response. */
export type ApiErrorBody = {
  error: string
  /** Machine-readable reason, when the UI needs to react to it (e.g. offer "Retire" instead). */
  code?: 'item_in_use' | 'in_use' | 'not_found' | 'validation' | 'reference' | 'unreadable_page'
  issues?: ApiIssue[]
}

/** POST /api/images */
export type UploadImageResponse = { id: string }
