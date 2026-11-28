// Mirrors the backend's consistent response shapes (see error.middleware.ts and
// the {data, page, limit, total, totalPages} pattern used by every list endpoint).
export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: { path: string; message: string }[];
  };
}

export interface PaginatedResponse<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
