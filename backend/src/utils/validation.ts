// Email validation
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Password validation (at least 6 chars)
export const isValidPassword = (password: string): boolean => {
  return password.length >= 6;
};

// Username validation (3-20 chars, alphanumeric + underscore)
export const isValidUsername = (username: string): boolean => {
  const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
  return usernameRegex.test(username);
};

export const validateRegisterData = (data: any) => {
  const errors: string[] = [];

  if (!data.email || !isValidEmail(data.email)) {
    errors.push('Invalid email format');
  }

  if (!data.password || !isValidPassword(data.password)) {
    errors.push('Password must be at least 6 characters');
  }

  if (!data.username || !isValidUsername(data.username)) {
    errors.push('Username must be 3-20 characters (alphanumeric + underscore)');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};
