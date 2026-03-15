/**
 * API Service — connects React frontend to PHP/MySQL backend
 * Re-exports from services/api.ts for backward compatibility
 */
export {
  adminLogin,
  adminLogout,
  verifyToken,
  changePassword,
  sendResetCode,
  verifyResetCode,
  resetPassword,
} from '@/services/api';
