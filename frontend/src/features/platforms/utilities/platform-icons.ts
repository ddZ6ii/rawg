import { BsGlobe, BsNintendoSwitch } from 'react-icons/bs'
import {
  FaAndroid,
  FaApple,
  FaLinux,
  FaPlaystation,
  FaWindows,
  FaXbox,
} from 'react-icons/fa'
import type { IconType } from 'react-icons/lib'
import { MdPhoneIphone, MdSmartphone } from 'react-icons/md'

/** Icon per parent platform slug. Platforms missing here have no icon. */
const PLATFORM_ICONS: Readonly<Record<string, IconType>> = {
  android: FaAndroid,
  linux: FaLinux,
  ios: MdPhoneIphone,
  mac: FaApple,
  mobile: MdSmartphone,
  nintendo: BsNintendoSwitch,
  pc: FaWindows,
  playstation: FaPlaystation,
  web: BsGlobe,
  xbox: FaXbox,
}

/** Returns the icon for a parent platform slug, or `undefined` if none. */
function getPlatformIcon(slug: string): IconType | undefined {
  return PLATFORM_ICONS[slug]
}

export { getPlatformIcon }
