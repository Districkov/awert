// Logger utility
const LOG_LEVELS = {
  ERROR: 'ERROR',
  WARN: 'WARN',
  INFO: 'INFO',
  DEBUG: 'DEBUG'
};

const formatLog = (level: string, message: string, data?: any) => {
  const timestamp = new Date().toISOString();
  const prefix = `[${timestamp}] [${level}]`;
  return data ? `${prefix} ${message} ${JSON.stringify(data)}` : `${prefix} ${message}`;
};

export const logger = {
  error: (message: string, data?: any) => {
    console.error(formatLog(LOG_LEVELS.ERROR, message, data));
  },
  warn: (message: string, data?: any) => {
    console.warn(formatLog(LOG_LEVELS.WARN, message, data));
  },
  info: (message: string, data?: any) => {
    console.log(formatLog(LOG_LEVELS.INFO, message, data));
  },
  debug: (message: string, data?: any) => {
    if (process.env.NODE_ENV === 'development') {
      console.log(formatLog(LOG_LEVELS.DEBUG, message, data));
    }
  }
};
