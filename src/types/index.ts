export type Locale = "en" | "ar";
export type Direction = "ltr" | "rtl";
export type Theme = "light" | "dark" | "system";

export type UserRole = "user" | "admin";

export interface User {
  id: string;
  clerkId: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  role: UserRole;
  locale: Locale;
  createdAt: string;
  updatedAt: string;
}

export interface Profile {
  id: string;
  userId: string;
  displayName: string | null;
  bio: string | null;
  preferences: UserPreferences;
  createdAt: string;
  updatedAt: string;
}

export interface UserPreferences {
  locale: Locale;
  theme: Theme;
  notifications: boolean;
}

export interface Career {
  id: string;
  slug: string;
  nameEn: string;
  nameAr: string;
  category: CareerCategory;
  icon: string;
  color: string;
  gradient: string;
  environment: string;
  accessories: string[];
  promptTemplate: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
}

export type CareerCategory =
  | "medical"
  | "science"
  | "sports"
  | "creative"
  | "emergency"
  | "technology"
  | "education"
  | "transportation"
  | "animals"
  | "business"
  | "government"
  | "fantasy";

export interface GeneratedImage {
  id: string;
  userId: string | null;
  sessionId: string;
  careerId: string;
  career?: Career;
  originalImageUrl: string;
  generatedImageUrl: string;
  prompt: string;
  status: GenerationStatus;
  metadata: ImageMetadata;
  createdAt: string;
}

export type GenerationStatus = "pending" | "processing" | "completed" | "failed";

export interface ImageMetadata {
  width: number;
  height: number;
  format: string;
  size: number;
  aiProvider: string;
  generationTime: number;
  model: string;
}

export interface Favorite {
  id: string;
  userId: string;
  generatedImageId: string;
  generatedImage?: GeneratedImage;
  createdAt: string;
}

export interface Download {
  id: string;
  userId: string | null;
  generatedImageId: string;
  format: DownloadFormat;
  createdAt: string;
}

export type DownloadFormat = "jpg" | "png" | "pdf" | "certificate";

export interface Session {
  id: string;
  userId: string | null;
  deviceId: string;
  locale: Locale;
  startedAt: string;
  lastActiveAt: string;
  metadata: Record<string, unknown>;
}

export interface Analytics {
  id: string;
  event: string;
  userId: string | null;
  sessionId: string | null;
  properties: Record<string, unknown>;
  createdAt: string;
}

export interface GenerationRequest {
  imageBase64: string;
  careerId: string;
  locale: Locale;
  sessionId: string;
  childName?: string;
}

export interface GenerationResponse {
  success: boolean;
  generatedImageId?: string;
  generatedImageUrl?: string;
  error?: string;
}

export interface DashboardStats {
  totalUsers: number;
  totalImages: number;
  totalDownloads: number;
  topCareers: Array<{ career: Career; count: number }>;
  dailyStats: Array<{ date: string; images: number; downloads: number }>;
  monthlyStats: Array<{ month: string; images: number; users: number }>;
  storageUsed: number;
  apiUsage: number;
  revenue: number;
}

export interface ApiError {
  message: string;
  code: string;
  statusCode: number;
}
