/**
 * User entity type
 */
export interface User {
  id: string;
  username: string;
  firstName: string;
  lastName?: string;
  email: string;
  avatar?: string;
  phone?: string;
  website?: string;
  bio?: string;
  status?: 'online' | 'away' | 'offline';
  lastSeen?: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Chat entity type
 */
export interface Chat {
  id: string;
  name: string;
  avatar?: string;
  description?: string;
  members: User[];
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Message entity type
 */
export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  content: string;
  type?: 'text' | 'image' | 'video' | 'audio' | 'file';
  mediaUrl?: string;
  createdAt: Date;
}

/**
 * Media upload response
 */
export interface MediaUploadResponse {
  id: string;
  url: string;
  name: string;
  type: string;
  size: number;
  createdAt: Date;
}
