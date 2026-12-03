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

export const ICON_MAP: Record<string, IconType> = {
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
