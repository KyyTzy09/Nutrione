'use client'

import { Consultant } from '@/components/doktorpage/ConsultantList'
import { ChatHeader } from '@/components/doktorpage/ChatHeader'
import { ChatMessages } from '@/components/doktorpage/ChatMessages'
import { ChatInput } from '@/components/doktorpage/ChatInput'

interface Props {
  consultant: Consultant | null
}

export function ChatWindow({ consultant }: Props) {
  if (!consultant) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-400">
        Pilih chat untuk mulai konsultasi
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col bg-white">
      <ChatHeader name={consultant.name} />
      <ChatMessages />
      <ChatInput />
    </div>
  )
}
