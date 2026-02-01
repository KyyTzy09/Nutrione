'use client'

import { useState } from 'react'
export interface Consultant {
  id: string
  name: string
  lastMessage: string
}
import { ConsultantList } from '@/components/doktorpage/ConsultantList'
import { ChatWindow } from '@/components/doktorpage/ChatWindow'

const dummyConsultants: Consultant[] = [
  { id: '1', name: 'Budi', lastMessage: 'Dok, saya pusing' },
  { id: '2', name: 'Siti', lastMessage: 'Hasil lab saya bagaimana?' },
  { id: '3', name: 'Andi', lastMessage: 'Perlu kontrol lagi?' },
]

export default function DoktorPage() {
  const [selected, setSelected] = useState<Consultant | null>(null)

  return (
    <div className="h-screen bg-gray-100 flex">
      {/* Sidebar */}
      <ConsultantList
        consultants={dummyConsultants}
        selected={selected}
        onSelect={setSelected}
      />

      {/* Chat Area */}
      <ChatWindow consultant={selected} />
    </div>
  )
}
