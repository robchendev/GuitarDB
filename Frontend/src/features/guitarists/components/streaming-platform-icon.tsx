import { FaRegQuestionCircle } from 'react-icons/fa';
import { FaAmazon } from 'react-icons/fa6';
import {
  SiApplemusic,
  SiDeezer,
  SiSpotify,
  SiYoutube,
  SiYoutubemusic,
} from 'react-icons/si';

import type { Guitarist } from '../types/guitarist';

const icons = {
  YouTube: SiYoutube,
  'Apple Music': SiApplemusic,
  'Amazon Music': FaAmazon,
  Spotify: SiSpotify,
  'YouTube Music': SiYoutubemusic,
  Deezer: SiDeezer,
  Other: FaRegQuestionCircle,
};

export function StreamingPlatformIcon({
  platform,
}: {
  platform: Guitarist['platforms'][number]['platform'];
}) {
  const Icon = icons[platform];
  return <Icon aria-hidden="true" focusable="false" />;
}
