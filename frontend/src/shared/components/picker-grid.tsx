export function PickerGrid({
  children,
  label,
}: React.PropsWithChildren<{ label: string }>) {
  return (
    <ul
      aria-label={label}
      className="grid grid-cols-[repeat(auto-fill,minmax(148px,1fr))] gap-2 py-0.5 sm:grid-cols-3"
    >
      {children}
    </ul>
  )
}
