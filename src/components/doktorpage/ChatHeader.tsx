interface Props {
  name: string
}

export function ChatHeader({ name }: Props) {
  return (
    <div className="p-4 border-b font-semibold">
      Chat dengan {name}
    </div>
  )
}
