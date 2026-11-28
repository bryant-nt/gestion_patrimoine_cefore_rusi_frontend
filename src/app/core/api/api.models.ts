export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  timestamp?: string;
  correlationId?: string;
}

export interface ApiError {
  success: false;
  status: number;
  code: string;
  message: string;
  path?: string;
  correlationId?: string;
  erreurs?: Record<string, string>;
}
