# Real-time Chat Implementation dengan WebSocket

## Perubahan yang Dilakukan

### 1. **LoadingAnimation.tsx** (Component Baru)
- Component reusable untuk menampilkan animasi loading saat menunggu response dari AI
- Menggunakan three dots bouncing animation dengan delay
- Konsisten dengan UI design yang ada

### 2. **healtassistent/page.tsx** (Update)
**Fitur Real-time dengan WebSocket:**
- Menggunakan state lokal `messages` dan `isWaitingForResponse` untuk mengelola pesan secara real-time
- Listener untuk event `new:message`: Menerima pesan baru dari user lain secara instant
- Listener untuk event `ai:response`: Menerima response dari AI dan menghilangkan loading state
- Auto-scroll ke bottom saat ada pesan baru
- Join/leave room otomatis saat component mount/unmount

**Animasi Loading:**
- Menampilkan `LoadingAnimation` component saat `isWaitingForResponse` = true
- Loading state terpicu saat user mengirim pesan

### 3. **BtnChat.tsx** (Update)
**Loading Spinner pada Button:**
- Tambahan loading spinner animasi pada send button saat proses mengirim/menunggu
- Input field di-disable saat loading
- Spinner berbentuk circular dengan border animation

### 4. **useChatSubmit.ts** (Update)
**Socket Integration:**
- Menerima `socket` instance sebagai prop
- Emit event `send:message` setelah message berhasil dikirim
- Data message langsung dikirim ke socket untuk real-time broadcast

## Event WebSocket yang Digunakan

```typescript
// Dari Frontend ke Backend
socket.emit("join:room", chatId)           // Join chat room
socket.emit("leave:room", chatId)          // Leave chat room
socket.emit("send:message", messageData)   // Kirim pesan

// Dari Backend ke Frontend
socket.on("new:message", handleNewMessage)      // Menerima pesan baru user
socket.on("ai:response", handleAIResponse)      // Menerima response dari AI
```

## Backend Integration (Perlu Diimplementasikan)

Backend perlu mendukung event-event berikut:

```go
// Join room - add user ke room chatId
socket.On("join:room", func(chatId string) {
    // Add socket connection ke room
})

// Leave room
socket.On("leave:room", func(chatId string) {
    // Remove socket connection dari room
})

// Send message - handle new message dari user
socket.On("send:message", func(data) {
    // Save message ke database
    // Emit "new:message" ke room untuk user lain
    // Process AI response (if sender is user)
    // Emit "ai:response" ke room saat AI sudah reply
})

// Broadcast AI response ke semua di room
io.To(chatId).Emit("ai:response", aiMessageData)
```

## UX Improvements

1. **Instant Feedback**: User melihat pesan mereka langsung tanpa menunggu
2. **Loading Animation**: Clear visual feedback saat menunggu AI response
3. **Real-time Collaboration**: Jika multiple users di chat yang sama, update langsung terlihat
4. **Better UX**: Input disabled saat loading, prevent double submit
5. **Auto-scroll**: Chat selalu scroll ke message terbaru

## Testing Checklist

- [ ] Pesan user muncul instant tanpa page refresh
- [ ] Loading animation muncul saat menunggu AI response
- [ ] AI response muncul dengan event socket
- [ ] Input field disabled saat loading
- [ ] Multiple windows/tabs menerima update real-time
- [ ] Message timestamp akurat
- [ ] Scroll otomatis ke message terbaru
