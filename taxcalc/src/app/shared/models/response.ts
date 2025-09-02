export interface Payload<T> {
  payload: T;
  errorMessage: string | null;
  totalCount: number | null;
  success: boolean;
  timestamp: Date;
}