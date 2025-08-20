export type ApiResponse<T = unknown> = {
  data: T;
  message?: string;
  success: boolean;
};

export type PaginatedResponse<T = unknown> = {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type ValidationError = {
  field: string;
  message: string;
};

export type LoadingState = 'idle' | 'loading' | 'success' | 'error';
