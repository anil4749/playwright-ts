export interface User {
  username: string;
  password: string;
}

export const standardUserCredentials: User = {
  username: 'standard_user',
  password: 'secret_sauce',
};

export const lockedOutUserCredentials: User = {
  username: 'locked_out_user',
  password: 'secret_sauce',
};

export const problemUserCredentials: User = {
  username: 'problem_user',
  password: 'secret_sauce',
};

export const performanceGlitchUserCredentials: User = {
  username: 'performance_glitch_user',
  password: 'secret_sauce',
};

export const errorUserCredentials: User = {
  username: 'error_user',
  password: 'secret_sauce',
};

export const visualTestUserCredentials: User = {
  username: 'visual_user',
  password: 'secret_sauce',
};

export const invalidUserCredentials: User = {
  username: 'invalid_user',
  password: 'invalid_password',
};

export const sauceDemoUsers: User[] = [
  standardUserCredentials,
  lockedOutUserCredentials,
  problemUserCredentials,
  performanceGlitchUserCredentials,
  errorUserCredentials,
  visualTestUserCredentials,
];

export const validUsers: User[] = [standardUserCredentials, visualTestUserCredentials];
