import { createElement } from 'react';
import toast from 'react-hot-toast';
import { MdOutlineSchedule } from 'react-icons/md';

export function notifyRateLimit(message: string) {
  toast(message, {
    id: 'rate-limit',
    duration: 6000,
    icon: createElement(MdOutlineSchedule, {
      'aria-hidden': true,
      size: 22,
      style: { flexShrink: 0, color: 'var(--fgColor-accent)' },
    }),
    ariaProps: { role: 'status', 'aria-live': 'polite' },
  });
}
