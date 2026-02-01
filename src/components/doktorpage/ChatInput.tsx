'use client'

import { Send } from 'lucide-react'

export function ChatInput() {
  return (
    <form className="p-4 border-t flex gap-2">
      <input
        type="text"
        placeholder="Ketik pesan..."
        className="flex-1 border rounded-lg px-3 py-2 focus:outline-none"
      />
      <button
        type="submit"
        className="bg-yellow-400 px-4 rounded-lg hover:bg-yellow-500 transition"
      >
        <Send className="w-4 h-4" />
      </button>
    </form>
  )
}
