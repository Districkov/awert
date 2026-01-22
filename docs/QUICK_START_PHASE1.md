# Quick Start Guide - Phase 1 Implementation

## 🚀 Running the Application

### Terminal 1: Start Backend
```bash
cd c:\Users\I_Solomin\Desktop\awert\backend
npm start
```

Expected output:
```
🚀 Server running on http://localhost:3000
Media service initialized
CORS enabled for http://localhost:5173
```

### Terminal 2: Start Frontend
```bash
cd c:\Users\I_Solomin\Desktop\awert\frontend
npm run dev
```

Expected output:
```
VITE v5.4.21 ready in XXX ms
➜  Local:   http://localhost:5173/
➜  press h to show help
```

## ✅ Testing New Features

### 1. User Registration & Login
1. Navigate to http://localhost:5173
2. Register new account or login
3. Go to chat screen

### 2. Media Upload Button
1. In chat window, click **📎** button in message input area
2. Three options appear: 🖼️ Image, 🎥 Video, 🎵 Audio
3. Click any option (currently shows console.log - Phase 1.2 integration coming)

### 3. User Profile Panel
1. In chat window header, click **ⓘ** button on right
2. Profile panel slides in from right side
3. Shows:
   - User avatar
   - Name and online status
   - Contact info (phone, email, website)
   - Media statistics
   - Action buttons (voice call, video call, block, share)
   - Media gallery preview

### 4. Call Buttons
- Click **☎️** for voice call (shows console message - Phase 2)
- Click **📹** for video call (shows console message - Phase 2)
- These are UI placeholders for Phase 2 WebRTC implementation

## 📁 Project Structure

```
backend/
├── src/
│   ├── index.ts (updated with media routes)
│   ├── services/
│   │   └── mediaService.ts (NEW - file management)
│   ├── routes/
│   │   └── media.ts (NEW - upload endpoints)
│   ├── utils/
│   ├── middleware/
│   └── ...
└── uploads/ (auto-created - stores uploaded files)

frontend/
├── src/
│   ├── components/
│   │   ├── ProfilePanel.tsx (NEW - user profile)
│   │   ├── FileUploader.tsx (NEW - file upload UI)
│   │   ├── ChatWindow.tsx (UPDATED)
│   │   ├── MessageInput.tsx (UPDATED)
│   │   └── ...
│   ├── hooks/
│   │   └── useMediaUpload.ts (NEW - upload logic)
│   ├── types/
│   │   └── index.ts (NEW - shared types)
│   ├── store/
│   │   ├── authStore.ts (UPDATED)
│   │   └── chatStore.ts (UPDATED)
│   ├── config/
│   │   └── api.ts (UPDATED)
│   └── ...
└── vite-env.d.ts (NEW - type definitions)
```

## 🔌 API Endpoints Now Available

### Media Upload
```
POST /api/media/upload
Content-Type: multipart/form-data
Authorization: Bearer <token>

Body: { file: File }
Response: { id, url, name, type, size, createdAt }
```

### Multiple Files Upload
```
POST /api/media/upload-multiple
Content-Type: multipart/form-data
Authorization: Bearer <token>

Body: { files: File[] }
Response: { files: [...], count: number }
```

### Get File Info
```
GET /api/media/info/:fileId
Authorization: Bearer <token>
Response: { ... }
```

### Delete File
```
DELETE /api/media/:fileId
Authorization: Bearer <token>
Response: { message: "Файл удален" }
```

### Download File
```
GET /uploads/:fileName
Response: File blob
```

## 🎨 UI Components Added

### ProfilePanel
- Shows in ChatWindow when ⓘ button clicked
- Displays full user profile
- Responsive (mobile overlay, desktop panel)
- Dark mode support

### FileUploader (In Progress)
- Drag & drop area
- Click to select
- Progress tracking
- File preview

### Enhanced MessageInput
- Media menu with three buttons
- Dark mode support
- Maintained text input functionality

## 🔍 Testing Tips

### Check Console
- Open browser DevTools (F12)
- Click media buttons to see console messages
- Check network tab for uploads

### Check Backend Logs
- Look for uploaded file confirmations
- Check `/backend/uploads/` directory for files
- Review error messages for validation issues

### Reset Database
```bash
cd backend
npm run prisma reset
npm run prisma migrate deploy
```

## ⚠️ Current Limitations

These features are NOT yet implemented:

- ❌ Actual image compression
- ❌ Video thumbnail generation
- ❌ Cloud storage (S3, etc.)
- ❌ Voice call functionality
- ❌ Video call functionality
- ❌ Audio playback in messages
- ❌ Image viewer component
- ❌ Gallery component

## ✨ Phase 1 Components Summary

| Component | Status | Location | Lines |
|-----------|--------|----------|-------|
| ProfilePanel | ✅ Complete | `frontend/src/components/ProfilePanel.tsx` | 241 |
| FileUploader | ✅ Complete | `frontend/src/components/FileUploader.tsx` | 231 |
| useMediaUpload | ✅ Complete | `frontend/src/hooks/useMediaUpload.ts` | 280 |
| MediaService | ✅ Complete | `backend/src/services/mediaService.ts` | 280 |
| Media Routes | ✅ Complete | `backend/src/routes/media.ts` | 230 |
| ChatWindow | ✅ Updated | `frontend/src/components/ChatWindow.tsx` | 195 |
| MessageInput | ✅ Updated | `frontend/src/components/MessageInput.tsx` | 75 |

## 🎯 What's Working

✅ User authentication (existing)
✅ Chat messaging (existing)
✅ WebSocket real-time updates (existing)
✅ Profile panel UI
✅ File upload infrastructure
✅ Media routes setup
✅ File validation
✅ Upload progress tracking
✅ Dark mode throughout

## 🚧 What's Next (Phase 1.2)

After this phase is working:

1. **Image Compression**
   - Integrate Sharp library
   - Compress on upload
   - Generate thumbnails

2. **Image Gallery Component**
   - Display uploaded images
   - Lightbox preview
   - Thumbnail grid

3. **Video/Audio Components**
   - Playback UI
   - Duration display
   - Media controls

See `docs/PHASE1_COMPLETION.md` for detailed implementation report.
