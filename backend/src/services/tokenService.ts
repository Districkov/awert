import jwt from 'jsonwebtoken';

export const generateTokens = (userId: string, email: string) => {
  const jwtSecret = process.env.JWT_SECRET;
  const jwtRefreshSecret = process.env.REFRESH_TOKEN_SECRET || process.env.JWT_REFRESH_SECRET;

  if (!jwtSecret) {
    throw new Error('JWT_SECRET environment variable is not set');
  }

  if (!jwtRefreshSecret) {
    throw new Error('REFRESH_TOKEN_SECRET or JWT_REFRESH_SECRET environment variable is not set');
  }

  const accessToken = jwt.sign(
    { id: userId, email },
    jwtSecret,
    { expiresIn: '15m' }
  );

  const refreshToken = jwt.sign(
    { id: userId, email },
    jwtRefreshSecret,
    { expiresIn: '7d' }
  );

  return { accessToken, refreshToken };
};
