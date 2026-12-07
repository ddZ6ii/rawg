import { Drawer as DrawerPrimitive } from 'vaul'

/**
 * Drawer opened from inside another drawer. Kept outside `ui/` so the
 * shadcn CLI can regenerate `ui/drawer.tsx` without losing it.
 */
export function DrawerNested({
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.NestedRoot>) {
  return <DrawerPrimitive.NestedRoot data-slot="drawer" {...props} />
}
