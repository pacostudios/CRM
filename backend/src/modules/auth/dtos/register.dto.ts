export interface RegisterDTO {
  companyName: string;
  name: string;
  email: string;
  password: string;
}

export interface LoginDTO {
  email: string;
  password: string;
}