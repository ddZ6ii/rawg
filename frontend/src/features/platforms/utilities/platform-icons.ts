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

export function getPlatformIcon(slug: string): IconType | undefined {
  return PLATFORM_ICONS[slug]
}
