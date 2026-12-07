export function PickerGrid({
  children,
  label,
}: React.PropsWithChildren<{ label: string }>) {
  return (
    <ul
      aria-label={label}
      className="grid grid-cols-2 gap-2 py-1.5 sm:grid-cols-3"
    >
      {children}
    </ul>
  )
}
