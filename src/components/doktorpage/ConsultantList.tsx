'use client'

export interface Consultant {
  id: string
  name: string
  lastMessage: string
}

interface Props {
  consultants: Consultant[]
  selected: Consultant | null
  onSelect: (c: Consultant) => void
}

export function ConsultantList({ consultants, selected, onSelect }: Props) {
  return (
    <aside className="w-72 bg-white border-r">
      <h2 className="p-4 font-bold text-lg border-b">Konsultan</h2>

      <div className="divide-y">
        {consultants.map((c) => (
          <button
            key={c.id}
            onClick={() => onSelect(c)}
            className={`w-full text-left p-4 hover:bg-gray-50 transition ${
              selected?.id === c.id ? 'bg-yellow-50' : ''
            }`}
          >
            <p className="font-semibold">{c.name}</p>
            <p className="text-sm text-gray-500 truncate">
              {c.lastMessage}
            </p>
          </button>
        ))}
      </div>
    </aside>
  )
}
