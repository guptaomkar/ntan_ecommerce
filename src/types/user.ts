export interface User {
  _id: string;
  name: string;
  email: string;
  phoneNumber?: string;
  isAdmin: boolean;
  isCompany: boolean;
  isPhoneVerified?: boolean;
  accessToken?: string;
  refreshToken?: string;
}
