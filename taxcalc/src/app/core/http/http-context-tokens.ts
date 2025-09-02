import { HttpContextToken } from '@angular/common/http';

export const SKIP_AUTH = new HttpContextToken<boolean>(() => false);
/** suppress global snackbars/logging for this request */
export const SILENT_ERRORS = new HttpContextToken<boolean>(() => false);