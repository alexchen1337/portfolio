import { SITE_NAME, SITE_URL } from '@/lib/site';
import { CARD_SIZE, socialCard } from '@/lib/social-card';

export const alt = SITE_NAME;
export const size = CARD_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return socialCard(SITE_NAME, new URL(SITE_URL).host);
}
