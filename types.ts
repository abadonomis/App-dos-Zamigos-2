export enum AnalysisType {
  DESCRIBE = 'DESCRIBE',
  OCR = 'OCR',
  OBJECTS = 'OBJECTS',
  CUSTOM = 'CUSTOM'
}

export interface AnalysisState {
  isLoading: boolean;
  result: string | null;
  error: string | null;
}

export interface ImageFile {
  file: File;
  previewUrl: string;
  base64: string;
  mimeType: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  avatarUrl?: string; // Nova propriedade
}

export interface Comment {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string; // Snapshot do avatar
  text: string;
  timestamp: number;
}

export interface Post {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string; // Snapshot do avatar
  imageUrl: string; 
  caption: string;
  aiAnalysis?: string;
  timestamp: number;
  likes: number;
  dislikes: number;
  userReaction?: 'like' | 'dislike' | null;
  comments: Comment[];
}

export interface Notification {
  id: string;
  recipientUserId: string;
  actorId: string; // ID de quem fez a ação para linkar ao perfil
  actorName: string;
  actorAvatar?: string; // Avatar para mostrar na notificação
  type: 'LIKE' | 'COMMENT';
  postId: string;
  previewText?: string;
  timestamp: number;
  isRead: boolean;
}