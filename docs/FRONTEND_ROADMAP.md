# 📱 Telegram Clone - Frontend Roadmap v2.0

## Executive Summary
Расширение функционала мессенджера с поддержкой медиа-контента, голосовых и видео звонков, а также профилем пользователя.

---

## 🎯 Phase 1: Media Foundation (Неделя 1-2)

### 1.1 File Upload System
**Задача:** Реализовать универсальную систему загрузки файлов

#### Технические требования:
```typescript
// Типы поддерживаемых файлов
const SUPPORTED_MEDIA = {
  IMAGES: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  VIDEOS: ['video/mp4', 'video/webm'],
  AUDIO: ['audio/mpeg', 'audio/wav', 'audio/ogg'],
  DOCUMENTS: ['application/pdf', 'application/msword']
};

// Ограничения
const LIMITS = {
  IMAGE: 10 * 1024 * 1024,      // 10MB
  VIDEO: 100 * 1024 * 1024,     // 100MB
  AUDIO: 20 * 1024 * 1024,      // 20MB
  DOCUMENT: 50 * 1024 * 1024    // 50MB
};
```

#### Компоненты:
- `<FileUploader />` - универсальный загрузчик с drag-and-drop
- `<ProgressBar />` - прогресс загрузки (%)
- `<MediaPreview />` - превью перед отправкой
- Hook: `useFileUpload()` - логика загрузки

#### API Endpoints:
```
POST /api/media/upload           - загрузить файл
POST /api/media/upload/multiple  - массовая загрузка
DELETE /api/media/:id            - удалить файл
GET /api/media/:id/download      - скачать файл
```

#### Функциональность:
- ✅ Drag & drop область
- ✅ Выбор из файловой системы
- ✅ Валидация типа и размера
- ✅ Компрессия изображений перед загрузкой
- ✅ Progress indicator с pause/resume
- ✅ Обработка ошибок и retry
- ✅ Отмена загрузки (AbortController)

---

### 1.2 Image Handling
**Задача:** Оптимизированная работа с изображениями

#### Требования:
```typescript
interface ImageMessage {
  id: string;
  chatId: string;
  senderId: string;
  imageUrl: string;
  thumbnailUrl: string;  // Для быстрой загрузки
  caption?: string;
  width: number;
  height: number;
  fileSize: number;
  createdAt: Date;
}
```

#### Компоненты:
- `<ImageViewer />` - просмотр с zooming/panning
- `<ImageGallery />` - галерея в чате
- `<ImageCompressor />` - сжатие перед отправкой

#### Функциональность:
- ✅ Отправка одной или нескольких картинок
- ✅ Автоматическое создание thumbnail
- ✅ Lazy loading для галереи
- ✅ Fullscreen просмотр
- ✅ Zoom и pan контролы
- ✅ Кэширование на клиенте

---

## 🎬 Phase 2: Rich Media (Неделя 3-4)

### 2.1 Video Messages
**Задача:** Поддержка видео сообщений

#### Требования:
```typescript
interface VideoMessage {
  id: string;
  chatId: string;
  senderId: string;
  videoUrl: string;
  thumbnailUrl: string;
  duration: number;
  width: number;
  height: number;
  fileSize: number;
  caption?: string;
  transcoding?: {
    status: 'pending' | 'processing' | 'completed' | 'failed';
    progress: number;
  };
}
```

#### Компоненты:
- `<VideoPlayer />` - плеер с контролами
- `<VideoUploader />` - загрузка видео с прогрессом
- `<VideoThumbnail />` - thumbnail с play icon

#### API Endpoints:
```
POST /api/media/video/upload          - загрузить видео
POST /api/media/video/:id/transcode   - конвертировать формат
GET /api/media/video/:id/stream       - потоковая трансляция
```

#### Функциональность:
- ✅ Upload видео до 100MB
- ✅ Автоматическое создание thumbnail
- ✅ HLS/DASH потоковая трансляция
- ✅ Адаптивный битрейт
- ✅ Сжатие перед отправкой (opaque)
- ✅ Поддержка субтитров

---

### 2.2 Voice Messages
**Задача:** Голосовые сообщения

#### Требования:
```typescript
interface VoiceMessage {
  id: string;
  chatId: string;
  senderId: string;
  audioUrl: string;
  duration: number;
  fileSize: number;
  waveform: number[];  // Для визуализации волны
  transcript?: string; // Опциональная расшифровка
  isListened: boolean;
}
```

#### Компоненты:
- `<VoiceRecorder />` - запись голоса
- `<AudioPlayer />` - проигрыватель с волной
- `<Waveform />` - визуализация аудио

#### WebRTC Audio API:
```typescript
// Использовать Web Audio API для записи
- MediaRecorder
- AudioContext
- AnalyserNode (для waveform)
```

#### Функциональность:
- ✅ Запись голоса прямо в чат
- ✅ Визуализация волны
- ✅ Limit время записи (5 мин)
- ✅ Отправка/отмена перед отправкой
- ✅ Одновременное воспроизведение
- ✅ Отметка "прослушано"

---

### 2.3 Video Messages (Like Stories)
**Задача:** Видео сообщения (до 60 сек, как stories)

#### Требования:
```typescript
interface StoryVideoMessage {
  id: string;
  chatId: string;
  senderId: string;
  videoUrl: string;
  duration: number; // max 60 sec
  filters?: string[];
  stickers?: Sticker[];
}
```

#### Компоненты:
- `<VideoRecorder />` - запись видео с фильтрами
- `<FilterButton />` - применение фильтров
- `<StickerPicker />` - добавление стикеров

#### Функциональность:
- ✅ Запись видео с камеры (max 60 сек)
- ✅ Вспышка и фильтры
- ✅ Добавление стикеров и текста
- ✅ Предпросмотр перед отправкой
- ✅ Сжатие перед отправкой

---

## 📞 Phase 3: Real-time Communication (Неделя 5-6)

### 3.1 Voice Calls (VoIP)
**Задача:** Голосовые звонки через WebRTC

#### Требования:
```typescript
interface VoiceCall {
  id: string;
  initiatorId: string;
  recipientId: string;
  status: 'ringing' | 'active' | 'ended';
  startedAt: Date;
  endedAt?: Date;
  duration?: number;
  missedCall?: boolean;
}
```

#### Архитектура:
```
WebRTC Setup:
├── STUN/TURN Servers
├── Signaling (Socket.IO)
├── Media Stream (getUserMedia)
└── Peer Connection (RTCPeerConnection)
```

#### Компоненты:
- `<CallIncoming />` - входящий звонок
- `<CallActive />` - активный звонок
- `<CallTimer />` - таймер разговора
- `<AudioLevel />` - индикатор громкости

#### Функциональность:
- ✅ Инициация звонка
- ✅ Рингтон при входящем звонке
- ✅ Прием/отклонение звонка
- ✅ Завершение звонка
- ✅ Громкая связь (speaker)
- ✅ Отключение микрофона (mute)
- ✅ История звонков

---

### 3.2 Video Calls
**Задача:** Видео звонки через WebRTC

#### Требования:
```typescript
interface VideoCall {
  id: string;
  initiatorId: string;
  recipientId: string;
  status: 'ringing' | 'active' | 'ended';
  startedAt: Date;
  endedAt?: Date;
  screenSharing?: boolean;
  recordingUrl?: string;
}
```

#### Компоненты:
- `<VideoCallWindow />` - окно видео звонка
- `<LocalVideo />` - локальное видео (small)
- `<RemoteVideo />` - видео собеседника (large)
- `<CallControls />` - управление звонком
- `<ScreenShare />` - демонстрация экрана

#### Функциональность:
- ✅ Видео звонки 1-на-1
- ✅ Переключение видео/аудио
- ✅ Демонстрация экрана
- ✅ Запись видео звонков
- ✅ Скриншоты во время звонка
- ✅ Профессиональный UI

#### Signaling Flow (Socket.IO):
```
call:initiate  → Backend → call:incoming → Recipient
call:accept    → Backend → call:accepted → Initiator
offer          → WebRTC SDP negotiation
answer         → WebRTC SDP negotiation
ice:candidate  → ICE candidates exchange
call:end       → Both parties
```

---

## 👤 Phase 4: User Profile & Settings (Неделя 7-8)

### 4.1 User Profile
**Задача:** Полноценный профиль пользователя

#### Страница: `/profile/:userId`

#### Требования:
```typescript
interface UserProfile {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  avatar: string;
  bio: string;
  phone?: string;
  website?: string;
  status: 'online' | 'away' | 'offline';
  lastSeen?: Date;
  isVerified?: boolean;
  badges?: Badge[];
  mediaCount: number;
  postsCount: number;
  followersCount: number;
  followingCount: number;
}
```

#### Компоненты:
- `<ProfileHeader />` - аватар, имя, статус
- `<ProfileStats />` - статистика
- `<ProfileBio />` - описание
- `<ProfileGallery />` - все медиа пользователя
- `<ProfileActions />` - кнопки (Edit, Call, Message и т.д.)

#### Функциональность:
- ✅ Просмотр профиля других юзеров
- ✅ Редактирование своего профиля
- ✅ Изменение аватара
- ✅ Статус онлайн/офлайн
- ✅ История медиа
- ✅ Список друзей
- ✅ Блокировка пользователя

---

### 4.2 Settings Page
**Задача:** Полные настройки приложения

#### Маршрут: `/settings`

#### Разделы:

#### 4.2.1 Account Settings
```typescript
{
  email: string;
  phone: string;
  twoFactorAuth: boolean;
  sessionManagement: ActiveSession[];
  privacyLevel: 'public' | 'friends' | 'private';
  allowMessagesFrom: 'all' | 'friends' | 'nobody';
  blockList: string[]; // Blocked user IDs
}
```

Компоненты:
- Change email/password
- Two-factor authentication
- Active sessions management
- Privacy settings
- Block list manager

#### 4.2.2 Notification Settings
```typescript
{
  sound: boolean;
  messageNotifications: boolean;
  callNotifications: boolean;
  typingIndicator: boolean;
  readReceipts: boolean;
  desktopNotifications: boolean;
  notificationSound: 'default' | 'custom';
  quietHours: {
    enabled: boolean;
    from: string; // HH:mm
    to: string;
  };
}
```

Компоненты:
- Toggle switches для каждой опции
- Sound picker
- Quiet hours time picker

#### 4.2.3 Appearance Settings
```typescript
{
  theme: 'light' | 'dark' | 'auto';
  fontSize: 'small' | 'medium' | 'large';
  chatBubbles: 'rounded' | 'square';
  accentColor: string; // hex
  backgroundImage?: string;
  compactMode: boolean;
}
```

Компоненты:
- Theme selector (light/dark/auto)
- Font size selector
- Appearance preview
- Background image picker

#### 4.2.4 Storage & Cache
```typescript
{
  cacheSize: number; // bytes
  autoDownloadMedia: 'never' | 'wifi' | 'always';
  mediaQuality: 'low' | 'medium' | 'high';
  clearCacheButton: () => void;
  storageUsage: {
    images: number;
    videos: number;
    documents: number;
  };
}
```

Компоненты:
- Storage usage bar
- Auto-download settings
- Clear cache button
- Media quality selector

#### 4.2.5 About Section
```
- App version
- Build number
- License
- Privacy policy link
- Terms of service link
- Report bug button
- Check updates button
```

---

## 🏗️ Architecture & Technical Stack

### File Structure:
```
frontend/src/
├── components/
│   ├── media/
│   │   ├── FileUploader.tsx
│   │   ├── ImageViewer.tsx
│   │   ├── VideoPlayer.tsx
│   │   ├── AudioPlayer.tsx
│   │   ├── Waveform.tsx
│   │   └── VoiceRecorder.tsx
│   ├── calls/
│   │   ├── VoiceCall.tsx
│   │   ├── VideoCall.tsx
│   │   ├── CallIncoming.tsx
│   │   ├── CallActive.tsx
│   │   └── ScreenShare.tsx
│   ├── profile/
│   │   ├── ProfileHeader.tsx
│   │   ├── ProfileGallery.tsx
│   │   ├── ProfileEdit.tsx
│   │   └── FollowButton.tsx
│   └── settings/
│       ├── SettingsMenu.tsx
│       ├── AccountSettings.tsx
│       ├── NotificationSettings.tsx
│       ├── AppearanceSettings.tsx
│       └── StorageSettings.tsx
├── hooks/
│   ├── useMediaUpload.ts
│   ├── useVoiceRecord.ts
│   ├── useWebRTC.ts
│   ├── useVoiceCall.ts
│   ├── useVideoCall.ts
│   └── useProfile.ts
├── services/
│   ├── mediaService.ts
│   ├── voiceCallService.ts
│   ├── videoCallService.ts
│   ├── rtcService.ts (WebRTC wrapper)
│   └── profileService.ts
├── store/
│   ├── mediaStore.ts
│   ├── callStore.ts
│   ├── profileStore.ts
│   └── settingsStore.ts
└── utils/
    ├── mediaUtils.ts (compress, validate)
    ├── rtcUtils.ts (WebRTC helpers)
    ├── callUtils.ts
    └── formatters.ts
```

### Key Libraries to Add:
```json
{
  "dependencies": {
    "simple-peer": "^9.11.1",
    "react-use-gesture": "^10.3.0",
    "react-swipe": "^0.1.0",
    "zustand": "^4.0.0",
    "react-dropzone": "^14.2.0",
    "react-icons": "^4.11.0",
    "compressorjs": "^1.2.1",
    "wavesurfer.js": "^6.6.0"
  }
}
```

### WebRTC Configuration:
```typescript
const RTC_CONFIG = {
  iceServers: [
    { urls: ['stun:stun1.l.google.com:19302'] },
    { urls: ['stun:stun2.l.google.com:19302'] },
    // Add TURN server for NAT traversal
    {
      urls: ['turn:your-turn-server.com:3478'],
      username: 'username',
      credential: 'password'
    }
  ],
  bundlePolicy: 'max-bundle' as const,
  rtcpMuxPolicy: 'require' as const
};
```

---

## 📊 State Management (Zustand)

### mediaStore.ts
```typescript
interface MediaStore {
  uploads: UploadTask[];
  addUpload: (task: UploadTask) => void;
  updateProgress: (id: string, progress: number) => void;
  removeUpload: (id: string) => void;
}
```

### callStore.ts
```typescript
interface CallStore {
  activeCall: Call | null;
  incomingCall: Call | null;
  callHistory: CallRecord[];
  
  initiateCall: (userId: string, type: 'voice' | 'video') => void;
  acceptCall: () => void;
  rejectCall: () => void;
  endCall: () => void;
  setActiveCall: (call: Call) => void;
}
```

### profileStore.ts
```typescript
interface ProfileStore {
  currentUser: User | null;
  viewedProfile: User | null;
  
  fetchProfile: (userId: string) => void;
  updateProfile: (data: Partial<User>) => void;
  uploadAvatar: (file: File) => void;
}
```

### settingsStore.ts
```typescript
interface SettingsStore {
  theme: 'light' | 'dark' | 'auto';
  notifications: NotificationSettings;
  appearance: AppearanceSettings;
  
  updateTheme: (theme: string) => void;
  updateNotifications: (settings: Partial<NotificationSettings>) => void;
  // ...
}
```

---

## 🔒 Security & Privacy

### Требования:
- ✅ HTTPS/WSS для всех соединений
- ✅ End-to-end encryption для видео/аудио (DTLS-SRTP)
- ✅ Валидация всех файлов на сервере
- ✅ Virus scanning для загруженных файлов
- ✅ Rate limiting на upload
- ✅ IP whitelist для WebRTC TURN
- ✅ Удаление медиа при удалении чата
- ✅ Приватный профиль по умолчанию

---

## ⚡ Performance Optimization

### Image Optimization:
```typescript
- WebP с fallback на JPEG
- Lazy loading для галерей
- Image CDN для кэширования
- Thumbnail generation на сервере
- Client-side compression перед upload
```

### Video Optimization:
```typescript
- HLS/DASH адаптивный битрейт
- Thumbnail extraction на сервере
- Video transcoding (H.264)
- Progressive download
```

### Audio Optimization:
```typescript
- Opus codec (лучшая компрессия)
- VBR encoding
- WAV для качества, MP3 для размера
```

### WebRTC Optimization:
```typescript
- VP8/VP9 для видео
- Opus для аудио
- Bitrate adaptation
- Bandwidth management
- Connection monitoring
```

---

## 📋 Development Checklist

### Phase 1:
- [ ] Setup media upload infrastructure
- [ ] Create FileUploader component
- [ ] Implement image compression
- [ ] Add image viewer
- [ ] Create image gallery

### Phase 2:
- [ ] Setup video upload
- [ ] Implement VideoPlayer
- [ ] Create voice recorder
- [ ] Audio player с waveform
- [ ] Story video recorder

### Phase 3:
- [ ] Setup WebRTC signaling
- [ ] Implement voice calls
- [ ] Implement video calls
- [ ] Screen sharing
- [ ] Call history

### Phase 4:
- [ ] User profile page
- [ ] Profile editing
- [ ] Settings page (5 sections)
- [ ] Privacy controls
- [ ] Block list

---

## 🧪 Testing Strategy

```typescript
// Unit Tests
- FileUpload validation
- Media compression
- WebRTC configuration
- Settings persistence

// Integration Tests
- End-to-end file upload flow
- Voice call signaling
- Profile update flow

// E2E Tests
- Cypress for user flows
- WebRTC peer connection test
- Media playback verification
```

---

## 📈 Success Metrics

- Upload success rate > 99%
- Video call connection time < 3s
- Audio latency < 150ms
- File compression ratio > 30%
- App performance score > 90

---

## 🎨 UI/UX Guidelines

### Design System Requirements:
- Consistent with Telegram UI
- Dark/Light mode support
- Responsive on mobile
- Accessibility (WCAG 2.1 AA)
- Loading states
- Error states
- Success feedback

### Icon Library:
- Use react-icons or custom SVGs
- Consistent sizing (24px default)
- Outlined and filled variants

### Animation:
- Smooth transitions (200-300ms)
- Micro-interactions for feedback
- Loading spinners
- Progress animations

---

## 🚀 Deployment Strategy

```bash
# Build optimization
npm run build -- --minify --analyze

# CDN for media files
- Images → Cloudinary/ImgIX
- Videos → AWS S3 + CloudFront
- Audio → AWS S3

# Database optimization
- Index on userId, chatId
- TTL for temporary files
- Archive old media
```

---

## 📞 Support & Documentation

- [ ] User guide for media features
- [ ] Admin guide for content moderation
- [ ] API documentation update
- [ ] Video tutorials for new features
- [ ] FAQ section in app

---

**Estimated Timeline: 8 недель**
**Team Size: 1-2 Senior Frontend Engineers**
**Complexity: High (WebRTC, Media Processing)**

