// ================================================================
// 📐 UI REFERENCE ANALYSIS
// ================================================================
// Based on Telegram Clone screenshot provided

/*
LAYOUT STRUCTURE:
┌─────────────────────────────────────────────────────────────────┐
│  SIDEBAR (280px)  │  CHAT AREA (flex)        │  PROFILE (380px) │
├──────────────────┼─────────────────────────┼──────────────────┤
│                  │                         │                  │
│ • Search Bar     │  Messages               │ • Header         │
│ • Chat List      │  (scrollable)           │   (name, status) │
│   - Avatar       │                         │                  │
│   - Name         │  Input Area             │ • Profile Info   │
│   - Last msg     │  (file upload, text)    │   - Avatar       │
│   - Time         │                         │   - Bio          │
│   - Unread count │                         │   - Contact      │
│                  │                         │                  │
│                  │                         │ • Actions        │
│                  │                         │   - Call         │
│                  │                         │   - Message      │
│                  │                         │   - Block        │
│                  │                         │                  │
└──────────────────┴─────────────────────────┴──────────────────┘

KEY FEATURES:
1. Profile Panel is TOGGLEABLE (slide in/out)
2. Chat List shows: avatar, name, last message, time
3. Messages have timestamps and read indicators
4. Profile shows: avatar, name, bio, phone, username
5. Action buttons: Call, Message, Block, Share Link
6. Top bar with contact info
7. Dark theme support
*/
