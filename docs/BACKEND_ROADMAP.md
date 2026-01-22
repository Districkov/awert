# 🏗️ Telegram Clone - Backend Roadmap v2.0

## Executive Summary
Расширение backend для поддержки медиа контента, WebRTC сигнализации, и управления пользовательскими профилями.

---

## 🎯 Phase 1: Media Infrastructure (Неделя 1-2)

### 1.1 Media Service Layer
**Задача:** Создать scalable сервис для управления медиа файлами

#### API Endpoints:

```typescript
// Upload
POST /api/media/upload
Body: FormData {
  file: File,
  chatId?: string,
  type: 'image' | 'video' | 'audio' | 'document'
}
Response: {
  id: string;
  url: string;
  thumbnailUrl?: string;
  size: number;
  duration?: number;
  mime: string;
}

// Download
GET /api/media/:id/download
GET /api/media/:id/stream (for video/audio)

// Delete
DELETE /api/media/:id

// List
GET /api/chats/:chatId/media?type=image&limit=20&offset=0
```

#### Database Schema:

```typescript
model Media {
  id            String    @id @default(cuid())
  type          String    // 'image', 'video', 'audio', 'document'
  originalName  String
  mime          String
  size          BigInt
  
  // File paths
  url           String    // Original file URL (S3)
  thumbnailUrl  String?   // For images/videos
  duration      Int?      // For audio/video in seconds
  
  // Metadata
  width         Int?      // For images/videos
  height        Int?      // For images/videos
  checksum      String    @unique // SHA256
  
  // Relations
  messageId     String?
  message       Message?  @relation(fields: [messageId], references: [id], onDelete: Cascade)
  uploadedBy    String
  uploader      User      @relation(fields: [uploadedBy], references: [id])
  
  // Timestamps
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  
  @@index([messageId])
  @@index([uploadedBy])
  @@index([type])
}
```

#### File Storage Options:

```typescript
// Option 1: AWS S3 (Recommended)
const s3Config = {
  bucket: 'telegram-clone-media',
  region: 'us-east-1',
  accessKeyId: process.env.AWS_ACCESS_KEY,
  secretAccessKey: process.env.AWS_SECRET_KEY
};

// Option 2: Google Cloud Storage
const gcsConfig = {
  projectId: process.env.GCP_PROJECT_ID,
  bucket: 'telegram-clone-media'
};

// Option 3: MinIO (Self-hosted)
const minioConfig = {
  endPoint: 'minio.example.com',
  port: 9000,
  accessKey: process.env.MINIO_ACCESS_KEY,
  secretKey: process.env.MINIO_SECRET_KEY
};
```

#### Service Implementation:

```typescript
// src/services/mediaService.ts
export class MediaService {
  
  async uploadFile(
    file: Express.Multer.File,
    userId: string,
    chatId?: string
  ): Promise<Media> {
    // 1. Validate file
    this.validateFile(file);
    
    // 2. Scan for viruses (ClamAV)
    await this.scanFile(file.path);
    
    // 3. Generate checksum
    const checksum = await this.generateChecksum(file.path);
    
    // 4. Check for duplicates
    const existing = await prisma.media.findUnique({ where: { checksum } });
    if (existing) return existing;
    
    // 5. Process media (compress/transcode)
    const processed = await this.processMedia(file);
    
    // 6. Upload to cloud storage
    const { originalUrl, thumbnailUrl } = await this.uploadToS3(processed);
    
    // 7. Save metadata to DB
    return prisma.media.create({
      data: {
        type: this.getMediaType(file.mime),
        originalName: file.originalname,
        mime: file.mimetype,
        size: file.size,
        checksum,
        url: originalUrl,
        thumbnailUrl,
        uploadedBy: userId
      }
    });
  }
  
  async getMediaByChat(chatId: string, type?: string, limit = 20, offset = 0) {
    return prisma.message.findMany({
      where: {
        chatId,
        media: type ? { type } : undefined
      },
      include: { media: true },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset
    });
  }
  
  async deleteMedia(mediaId: string, userId: string) {
    const media = await prisma.media.findUnique({ where: { id: mediaId } });
    
    if (!media || media.uploadedBy !== userId) {
      throw new Error('Unauthorized');
    }
    
    // Delete from S3
    await this.deleteFromS3(media.url);
    if (media.thumbnailUrl) {
      await this.deleteFromS3(media.thumbnailUrl);
    }
    
    // Delete from DB
    return prisma.media.delete({ where: { id: mediaId } });
  }
}
```

#### Middleware для upload:

```typescript
// src/middleware/uploadMiddleware.ts
import multer from 'multer';
import path from 'path';

const upload = multer({
  dest: '/tmp/uploads',
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB
    files: 5
  },
  fileFilter: (req, file, cb) => {
    const allowed = [
      'image/jpeg', 'image/png', 'image/webp', 'image/gif',
      'video/mp4', 'video/webm',
      'audio/mpeg', 'audio/wav', 'audio/ogg',
      'application/pdf'
    ];
    
    if (!allowed.includes(file.mimetype)) {
      cb(new Error('File type not allowed'));
    } else {
      cb(null, true);
    }
  }
});

export default upload;
```

---

### 1.2 Image Processing
**Задача:** Оптимизация изображений

#### Sharp Integration:

```typescript
// src/services/imageProcessingService.ts
import sharp from 'sharp';

export class ImageProcessingService {
  
  async compressImage(inputPath: string): Promise<string> {
    const outputPath = `${inputPath}.webp`;
    
    await sharp(inputPath)
      .webp({ quality: 80 })
      .resize(2048, 2048, { fit: 'inside', withoutEnlargement: true })
      .toFile(outputPath);
    
    return outputPath;
  }
  
  async generateThumbnail(inputPath: string): Promise<string> {
    const outputPath = `${inputPath}.thumb.webp`;
    
    await sharp(inputPath)
      .resize(300, 300, { fit: 'cover' })
      .webp({ quality: 70 })
      .toFile(outputPath);
    
    return outputPath;
  }
  
  async getImageMetadata(inputPath: string) {
    const metadata = await sharp(inputPath).metadata();
    return {
      width: metadata.width,
      height: metadata.height,
      format: metadata.format,
      hasAlpha: metadata.hasAlpha,
      density: metadata.density
    };
  }
}
```

#### Dependencies to Add:
```json
{
  "dependencies": {
    "sharp": "^0.33.0",
    "aws-sdk": "^2.1.0",
    "multer": "^1.4.5",
    "ffmpeg-static": "^5.2.0",
    "clamav.js": "^1.2.0"
  }
}
```

---

## 🎬 Phase 2: Video & Audio Processing (Неделя 3-4)

### 2.1 Video Transcoding Service
**Задача:** Конвертация видео в оптимальные форматы

#### API Endpoints:

```typescript
POST /api/media/video/upload
POST /api/media/video/:id/transcode
GET /api/media/video/:id/manifest (HLS)
GET /api/media/video/:id/stream
```

#### Database Schema:

```typescript
model VideoTranscode {
  id              String    @id @default(cuid())
  mediaId         String
  media           Media     @relation(fields: [mediaId], references: [id], onDelete: Cascade)
  
  // Transcoding details
  quality         String    // '720p', '480p', '360p'
  bitrate         Int       // in kbps
  codec           String    // 'h264', 'h265'
  
  // Status
  status          String    @default("pending") // pending, processing, completed, failed
  progress        Int       @default(0) // 0-100%
  errorMessage    String?
  
  // Output
  outputUrl       String?
  duration        Int?      // in seconds
  fileSize        BigInt?
  
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  
  @@index([mediaId])
}
```

#### FFmpeg Service:

```typescript
// src/services/videoTranscodingService.ts
import ffmpeg from 'fluent-ffmpeg';
import { BullQueue } from 'bull';

export class VideoTranscodingService {
  private queue: BullQueue;
  
  constructor() {
    this.queue = new BullQueue('video-transcoding');
    this.setupWorker();
  }
  
  async transcodeVideo(
    mediaId: string,
    inputPath: string,
    qualities: string[] = ['720p', '480p', '360p']
  ) {
    // Add job to queue
    const job = await this.queue.add(
      { mediaId, inputPath, qualities },
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: true
      }
    );
    
    return job;
  }
  
  private setupWorker() {
    this.queue.process(async (job) => {
      const { mediaId, inputPath, qualities } = job.data;
      const media = await prisma.media.findUnique({ where: { id: mediaId } });
      
      for (const quality of qualities) {
        try {
          const transcode = await prisma.videoTranscode.create({
            data: {
              mediaId,
              quality,
              status: 'processing'
            }
          });
          
          await this.processQuality(inputPath, transcode, quality);
          
          await prisma.videoTranscode.update({
            where: { id: transcode.id },
            data: { status: 'completed' }
          });
        } catch (error) {
          await prisma.videoTranscode.update({
            where: { id: transcode.id },
            data: {
              status: 'failed',
              errorMessage: error.message
            }
          });
        }
        
        // Report progress
        job.progress(Math.floor((qualities.indexOf(quality) + 1) / qualities.length * 100));
      }
    });
  }
  
  private async processQuality(
    inputPath: string,
    transcode: VideoTranscode,
    quality: string
  ) {
    const { bitrate, height } = this.getQualitySettings(quality);
    const outputPath = `${inputPath}.${quality}.mp4`;
    
    return new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .videoCodec('libx264')
        .audioCodec('aac')
        .videoBitrate(bitrate)
        .size(`?x${height}`)
        .output(outputPath)
        .on('end', () => resolve(outputPath))
        .on('error', reject)
        .run();
    });
  }
  
  private getQualitySettings(quality: string) {
    const settings = {
      '1080p': { bitrate: 5000, height: 1080 },
      '720p': { bitrate: 2500, height: 720 },
      '480p': { bitrate: 1000, height: 480 },
      '360p': { bitrate: 500, height: 360 }
    };
    return settings[quality];
  }
}
```

### 2.2 HLS Live Streaming
**Задача:** Потоковая трансляция видео

#### Setup:

```typescript
// src/services/hlsService.ts
import { spawn } from 'child_process';

export class HLSService {
  
  async createHLSStream(videoPath: string): Promise<string> {
    const outputDir = `/media/hls/${Date.now()}`;
    
    const command = [
      '-i', videoPath,
      '-c:v', 'libx264',
      '-c:a', 'aac',
      '-hls_time', '10',
      '-hls_list_size', '0',
      '-f', 'hls',
      `${outputDir}/playlist.m3u8`
    ];
    
    return new Promise((resolve, reject) => {
      const process = spawn('ffmpeg', command);
      process.on('close', (code) => {
        code === 0 ? resolve(`${outputDir}/playlist.m3u8`) : reject(code);
      });
    });
  }
  
  async getManifest(manifestPath: string): Promise<string> {
    // Return HLS manifest
    return fs.readFileSync(manifestPath, 'utf-8');
  }
}
```

### 2.3 Voice Message Service
**Задача:** Обработка голосовых сообщений

#### Database Schema:

```typescript
model VoiceMessage {
  id            String    @id @default(cuid())
  messageId     String
  message       Message   @relation(fields: [messageId], references: [id], onDelete: Cascade)
  
  audioUrl      String
  duration      Int       // in seconds
  waveform      Float[]   // normalized wave data
  transcript    String?   // Optional speech-to-text
  
  createdAt     DateTime  @default(now())
  
  @@index([messageId])
}
```

#### Waveform Generation:

```typescript
// src/services/audioProcessingService.ts
import { exec } from 'child_process';

export class AudioProcessingService {
  
  async generateWaveform(audioPath: string): Promise<number[]> {
    // Use ffmpeg to extract audio levels
    const samples = 100; // resolution
    const command = `ffmpeg -i "${audioPath}" -filter "asplit=2[a][b],[a]aformat=channel_layouts=mono[a],[b]aformat=channel_layouts=mono[b]" -map "[a]" -f u16le -ac 1 -ar 16000 - | od -An -tu2 -v`;
    
    return new Promise((resolve, reject) => {
      exec(command, (error, stdout) => {
        if (error) reject(error);
        
        const levels = stdout.trim().split('\n').map(line => {
          const values = line.trim().split(/\s+/).map(Number);
          const max = Math.max(...values);
          return max / 65535; // normalize to 0-1
        });
        
        // Resample to fixed size
        resolve(this.resample(levels, samples));
      });
    });
  }
  
  private resample(data: number[], targetSize: number): number[] {
    const ratio = data.length / targetSize;
    const result: number[] = [];
    
    for (let i = 0; i < targetSize; i++) {
      const idx = Math.floor(i * ratio);
      result.push(data[idx] || 0);
    }
    
    return result;
  }
}
```

#### Speech-to-Text (Optional):

```typescript
// Using Google Cloud Speech-to-Text
import speech from '@google-cloud/speech';

async function transcribeAudio(audioPath: string): Promise<string> {
  const client = new speech.SpeechClient();
  
  const audio = {
    content: fs.readFileSync(audioPath).toString('base64'),
  };
  
  const request = {
    audio: audio,
    config: {
      encoding: 'LINEAR16',
      sampleRateHertz: 16000,
      languageCode: 'ru-RU',
    },
  };
  
  const [response] = await client.recognize(request);
  const transcription = response.results
    .map(result => result.alternatives[0].transcript)
    .join('\n');
  
  return transcription;
}
```

---

## 📞 Phase 3: WebRTC Signaling (Неделя 5-6)

### 3.1 Call Service & Signaling
**Задача:** Управление голосовыми и видео звонками

#### Database Schema:

```typescript
model Call {
  id              String    @id @default(cuid())
  type            String    // 'voice' | 'video'
  
  initiatorId     String
  initiator       User      @relation("CallInitiator", fields: [initiatorId], references: [id])
  
  recipientId     String
  recipient       User      @relation("CallRecipient", fields: [recipientId], references: [id])
  
  status          String    @default("ringing") // ringing, active, rejected, missed, ended
  
  startedAt       DateTime?
  endedAt         DateTime?
  duration        Int?      // in seconds
  
  recordingUrl    String?   // if recorded
  
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  
  @@index([initiatorId])
  @@index([recipientId])
  @@index([status])
}

model CallStatistics {
  id              String    @id @default(cuid())
  callId          String
  
  // Connection metrics
  connectionTime  Int       // milliseconds
  latency         Int       // average latency
  packetLoss      Float     // percentage
  
  // Audio metrics
  audioCodec      String
  audioBitrate    Int
  
  // Video metrics (if video call)
  videoCodec      String?
  videoBitrate    Int?
  fps             Int?
  resolution      String?   // 1920x1080
  
  createdAt       DateTime  @default(now())
}
```

#### Socket.IO Events:

```typescript
// src/services/callService.ts
export class CallService {
  
  registerCallHandlers(io: Server, socket: Socket) {
    // Initiate call
    socket.on('call:initiate', async (data: InitiateCallData) => {
      const { recipientId, type } = data;
      const initiatorId = socket.data.userId;
      
      // Create call record
      const call = await prisma.call.create({
        data: {
          type,
          initiatorId,
          recipientId,
          status: 'ringing'
        }
      });
      
      // Send to recipient
      io.to(recipientId).emit('call:incoming', {
        callId: call.id,
        initiatorId,
        initiatorUsername: initiator.username,
        initiatorAvatar: initiator.avatar,
        type
      });
      
      // Set timeout for missed call
      setTimeout(() => {
        const callRecord = await prisma.call.findUnique({ where: { id: call.id } });
        if (callRecord?.status === 'ringing') {
          await prisma.call.update({
            where: { id: call.id },
            data: { status: 'missed' }
          });
          socket.emit('call:missed', { callId: call.id });
        }
      }, 45000); // 45 second timeout
    });
    
    // Accept call
    socket.on('call:accept', async (data: { callId: string }) => {
      const call = await prisma.call.update({
        where: { id: data.callId },
        data: { status: 'active', startedAt: new Date() }
      });
      
      // Notify initiator
      io.to(call.initiatorId).emit('call:accepted', { callId: data.callId });
    });
    
    // WebRTC Offer/Answer
    socket.on('call:offer', (data: { callId: string; offer: RTCSessionDescriptionInit }) => {
      const call = prisma.call.findUnique({ where: { id: data.callId } });
      io.to(call.recipientId).emit('call:offer', {
        callId: data.callId,
        offer: data.offer
      });
    });
    
    socket.on('call:answer', (data: { callId: string; answer: RTCSessionDescriptionInit }) => {
      const call = prisma.call.findUnique({ where: { id: data.callId } });
      io.to(call.initiatorId).emit('call:answer', {
        callId: data.callId,
        answer: data.answer
      });
    });
    
    // ICE Candidates
    socket.on('ice:candidate', (data: { callId: string; candidate: RTCIceCandidate }) => {
      const call = prisma.call.findUnique({ where: { id: data.callId } });
      const recipientId = socket.data.userId === call.initiatorId
        ? call.recipientId
        : call.initiatorId;
      
      io.to(recipientId).emit('ice:candidate', {
        callId: data.callId,
        candidate: data.candidate
      });
    });
    
    // End call
    socket.on('call:end', async (data: { callId: string; statistics?: CallStatistics }) => {
      const call = await prisma.call.update({
        where: { id: data.callId },
        data: {
          status: 'ended',
          endedAt: new Date(),
          duration: Math.floor(
            (new Date().getTime() - call.startedAt!.getTime()) / 1000
          )
        }
      });
      
      // Save statistics
      if (data.statistics) {
        await prisma.callStatistics.create({
          data: {
            callId: data.callId,
            ...data.statistics
          }
        });
      }
      
      // Notify both parties
      io.to(call.recipientId).emit('call:ended', { callId: data.callId });
      io.to(call.initiatorId).emit('call:ended', { callId: data.callId });
    });
    
    // Reject call
    socket.on('call:reject', async (data: { callId: string }) => {
      const call = await prisma.call.update({
        where: { id: data.callId },
        data: { status: 'rejected' }
      });
      
      io.to(call.initiatorId).emit('call:rejected', { callId: data.callId });
    });
  }
}
```

### 3.2 TURN Server Configuration
**Задача:** Setup TURN сервера для NAT traversal

#### Deployment Options:

```typescript
// Option 1: coturn (Self-hosted)
// Installation: apt-get install coturn
// Config: /etc/coturn/turnserver.conf

const turnConfig = {
  server: {
    url: 'turn:your-server.com:3478',
    username: 'user',
    credential: 'pass'
  }
};

// Option 2: AWS AppRTC (Google's solution)
// https://apprtc.appspot.com/

// Option 3: Commercial TURN services
// - Twilio
// - Xirsys
// - Freeswitch
```

---

## 👤 Phase 4: User Profile & Friends (Неделя 7-8)

### 4.1 User Profile Service
**Задача:** Полноценное управление профилем

#### Database Schema Update:

```typescript
model User {
  id              String    @id @default(cuid())
  email           String    @unique
  username        String    @unique
  password        String
  
  // Profile info
  firstName       String?
  lastName        String?
  avatar          String?
  bio             String?
  phone           String?
  website         String?
  
  // Status
  status          String    @default("offline") // online, away, offline
  lastSeen        DateTime  @default(now())
  
  // Settings
  privacyLevel    String    @default("friends") // public, friends, private
  allowMessages   String    @default("all") // all, friends, nobody
  
  // Verification
  isVerified      Boolean   @default(false)
  verificationBadge String?  // emoji or badge
  
  // Relations
  chats           ChatMember[]
  messages        Message[]
  media           Media[]
  sentCalls       Call[]    @relation("CallInitiator")
  receivedCalls   Call[]    @relation("CallRecipient")
  friends         Friend[]  @relation("user")
  friendOf        Friend[]  @relation("friend")
  blockedUsers    BlockList[]
  blockedBy       BlockList[] @relation("blockedBy")
  
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  
  @@index([status])
  @@index([lastSeen])
}

model Friend {
  id              String    @id @default(cuid())
  userId          String
  user            User      @relation("user", fields: [userId], references: [id], onDelete: Cascade)
  
  friendId        String
  friend          User      @relation("friend", fields: [friendId], references: [id], onDelete: Cascade)
  
  status          String    @default("pending") // pending, accepted, rejected
  createdAt       DateTime  @default(now())
  
  @@unique([userId, friendId])
  @@index([userId])
  @@index([friendId])
}

model BlockList {
  id              String    @id @default(cuid())
  userId          String
  user            User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  blockedId       String
  blockedUser     User      @relation("blockedBy", fields: [blockedId], references: [id], onDelete: Cascade)
  
  createdAt       DateTime  @default(now())
  
  @@unique([userId, blockedId])
  @@index([userId])
}

model UserSettings {
  id              String    @id @default(cuid())
  userId          String    @unique
  user            User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  // Notifications
  soundEnabled    Boolean   @default(true)
  messageNotif    Boolean   @default(true)
  callNotif       Boolean   @default(true)
  typingIndicator Boolean   @default(true)
  readReceipts    Boolean   @default(true)
  
  // Appearance
  theme           String    @default("light") // light, dark, auto
  fontSize        String    @default("medium") // small, medium, large
  
  // Privacy
  showOnlineStatus Boolean  @default(true)
  allowCalls      Boolean   @default(true)
  
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
}
```

#### API Endpoints:

```typescript
// Get profile
GET /api/users/:userId
Response: {
  id: string;
  username: string;
  firstName?: string;
  lastName?: string;
  avatar?: string;
  bio?: string;
  status: 'online' | 'away' | 'offline';
  isVerified: boolean;
  friendCount: number;
  mediaCount: number;
}

// Update profile
PUT /api/users/:userId
Body: {
  firstName?: string;
  lastName?: string;
  bio?: string;
  website?: string;
  privacyLevel?: string;
}

// Upload avatar
POST /api/users/:userId/avatar
Body: FormData { avatar: File }

// Get friends
GET /api/users/:userId/friends?status=accepted

// Add friend
POST /api/users/:userId/friends/:friendId
Response: { status: 'pending' }

// Accept friend request
PUT /api/users/:userId/friends/:friendId
Body: { action: 'accept' | 'reject' }

// Block user
POST /api/users/:userId/block/:blockedId

// Unblock user
DELETE /api/users/:userId/block/:blockedId
```

#### Service Implementation:

```typescript
// src/services/userService.ts
export class UserService {
  
  async getProfile(userId: string, requiredBy?: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        media: { take: 10 },
        _count: {
          select: {
            friends: { where: { status: 'accepted' } },
            media: true
          }
        }
      }
    });
    
    if (!user) throw new NotFoundError('User not found');
    
    // Check privacy
    if (user.privacyLevel === 'private' && requiredBy !== userId) {
      const isFriend = await this.areFriends(userId, requiredBy!);
      if (!isFriend) throw new ForbiddenError('Profile is private');
    }
    
    return {
      id: user.id,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      avatar: user.avatar,
      bio: user.bio,
      status: user.status,
      lastSeen: user.lastSeen,
      isVerified: user.isVerified,
      friendCount: user._count.friends,
      mediaCount: user._count.media
    };
  }
  
  async updateProfile(userId: string, data: Partial<User>) {
    return prisma.user.update({
      where: { id: userId },
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        bio: data.bio,
        website: data.website,
        privacyLevel: data.privacyLevel,
        allowMessages: data.allowMessages
      }
    });
  }
  
  async addFriend(userId: string, friendId: string) {
    // Check if already friends
    const existing = await prisma.friend.findUnique({
      where: {
        userId_friendId: { userId, friendId }
      }
    });
    
    if (existing) throw new ConflictError('Already friends');
    
    // Create friend request
    return prisma.friend.create({
      data: {
        userId,
        friendId,
        status: 'pending'
      }
    });
  }
  
  async acceptFriendRequest(userId: string, friendId: string) {
    return prisma.friend.updateMany({
      where: {
        userId: friendId,
        friendId: userId,
        status: 'pending'
      },
      data: { status: 'accepted' }
    });
  }
  
  async blockUser(userId: string, blockedId: string) {
    return prisma.blockList.create({
      data: {
        userId,
        blockedId
      }
    });
  }
  
  async isBlocked(userId: string, checkUserId: string): Promise<boolean> {
    const blocked = await prisma.blockList.findUnique({
      where: {
        userId_blockedId: { userId, blockedId: checkUserId }
      }
    });
    return !!blocked;
  }
  
  private async areFriends(userId: string, otherUserId: string): Promise<boolean> {
    const friendship = await prisma.friend.findFirst({
      where: {
        OR: [
          { userId, friendId: otherUserId },
          { userId: otherUserId, friendId: userId }
        ],
        status: 'accepted'
      }
    });
    return !!friendship;
  }
}
```

### 4.2 User Status Management
**Задача:** Real-time статус пользователя

#### Implementation:

```typescript
// src/services/statusService.ts
export class StatusService {
  private userSockets = new Map<string, Set<string>>();
  
  registerStatusHandlers(io: Server, socket: Socket) {
    const userId = socket.data.userId;
    
    // Track user connections
    if (!this.userSockets.has(userId)) {
      this.userSockets.set(userId, new Set());
      
      // User came online
      io.emit('user:online', { userId });
      this.updateUserStatus(userId, 'online');
    }
    
    this.userSockets.get(userId)!.add(socket.id);
    
    // Disconnect handler
    socket.on('disconnect', () => {
      const sockets = this.userSockets.get(userId);
      sockets?.delete(socket.id);
      
      if (sockets?.size === 0) {
        this.userSockets.delete(userId);
        
        // User went offline
        io.emit('user:offline', { userId, lastSeen: new Date() });
        this.updateUserStatus(userId, 'offline');
      }
    });
    
    // Idle detection
    let idleTimer: NodeJS.Timeout;
    socket.on('user:active', () => {
      clearTimeout(idleTimer);
      this.updateUserStatus(userId, 'online');
      io.emit('user:online', { userId });
      
      // Set idle timeout (5 minutes)
      idleTimer = setTimeout(() => {
        this.updateUserStatus(userId, 'away');
        io.emit('user:away', { userId });
      }, 5 * 60 * 1000);
    });
  }
  
  private async updateUserStatus(userId: string, status: string) {
    await prisma.user.update({
      where: { id: userId },
      data: {
        status,
        lastSeen: new Date()
      }
    });
  }
}
```

---

## 🛡️ Security & Privacy

### Authentication & Authorization
- ✅ JWT tokens (access + refresh)
- ✅ Role-based access control (RBAC)
- ✅ Rate limiting on sensitive endpoints
- ✅ HTTPS/TLS enforcement

### Data Privacy
- ✅ End-to-end encryption for calls (DTLS-SRTP)
- ✅ File scanning for viruses
- ✅ PII handling compliance (GDPR)
- ✅ Automatic deletion of old call records
- ✅ User consent for recording

### Media Security
- ✅ Virus scanning (ClamAV)
- ✅ File type validation
- ✅ Size restrictions
- ✅ Checksum validation
- ✅ CDN DDoS protection

---

## 📊 Database Optimization

```sql
-- Indexes for frequently queried fields
CREATE INDEX idx_media_userId ON media(uploadedBy);
CREATE INDEX idx_call_status ON call(status);
CREATE INDEX idx_friend_status ON friend(status);
CREATE INDEX idx_user_status ON "user"(status);

-- TTL for temporary data (archived after 90 days)
CREATE INDEX idx_message_createdAt ON message(createdAt) WHERE deleted_at IS NULL;

-- Partitioning for large tables
-- Partition messages by date range for faster queries
ALTER TABLE message PARTITION BY RANGE (YEAR(createdAt)) (
  PARTITION p2024 VALUES LESS THAN (2025),
  PARTITION p2025 VALUES LESS THAN (2026),
  PARTITION future VALUES LESS THAN MAXVALUE
);
```

---

## 🚀 Deployment Strategy

### Docker Compose for Services:

```yaml
version: '3.8'
services:
  # Backend
  backend:
    build: ./backend
    ports:
      - "3000:3000"
    environment:
      DATABASE_URL: postgresql://user:pass@db:5432/telegram
      JWT_SECRET: ${JWT_SECRET}
      AWS_ACCESS_KEY: ${AWS_ACCESS_KEY}
      AWS_SECRET_KEY: ${AWS_SECRET_KEY}
    depends_on:
      - db
      - redis
  
  # Database
  db:
    image: postgres:15-alpine
    volumes:
      - postgres_data:/var/lib/postgresql/data
  
  # Redis for queues
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
  
  # S3-compatible storage
  minio:
    image: minio/minio
    ports:
      - "9000:9000"
    environment:
      MINIO_ROOT_USER: minioadmin
      MINIO_ROOT_PASSWORD: minioadmin

volumes:
  postgres_data:
```

---

## 📈 Success Metrics

- Video call connection time < 3s
- Media upload success rate > 99.5%
- Audio latency < 150ms
- Transcoding time < 5 min for 1GB video
- User status update latency < 100ms
- Call record save latency < 50ms

---

**Estimated Timeline: 8 weeks**
**Team Size: 2-3 Backend Engineers**
**Complexity: Very High**

