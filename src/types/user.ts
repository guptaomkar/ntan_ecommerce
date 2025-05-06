export interface User {
  _id: string;
  name: string;
  email: string;
  isAdmin: boolean;
  isCompany: boolean;
  accessToken?: string;
  refreshToken?: string;
}
