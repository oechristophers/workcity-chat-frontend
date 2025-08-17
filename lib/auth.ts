export interface User {
  _id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  username?: string;
  profilePicture?: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}
