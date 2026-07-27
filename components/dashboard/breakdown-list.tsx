type Item = { label: string; value: number; share: number }

export function BreakdownList({
  title,
  subtitle,
  items,
}: {
  title: string
  subtitle: string
  items: Item[]
}) {
  return (
    <div className="glass rounded-2xl p-5">
      <h2 className="font-display text-base font-bold">{title}</h2>
      <p className="text-xs text-muted-foreground">{subtitle}</p>

      <div className="mt-5 flex flex-col gap-4">
        {items.map((it) => (
          <div key={it.label}>
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">{it.label}</span>
              <span className="text-muted-foreground">
                ${it.value.toLocaleString()} · {it.share}%
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
                style={{ width: `${it.share}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
