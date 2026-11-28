import { statusText } from '../../utils/statusText';

type Tone = 'neutral' | 'leaf' | 'turmeric' | 'brick' | 'pen';

const TONE_CLASSES: Record<Tone, string> = {
  neutral: 'bg-paper-dim text-ink-soft',
  leaf: 'bg-leaf-tint text-leaf-deep',
  turmeric: 'bg-turmeric-tint text-turmeric-deep',
  brick: 'bg-brick-tint text-brick',
  pen: 'bg-pen-tint text-pen-deep',
};

/** Server codes such as "ACTIVE" or "PENDING" are shown in sentence case, never shouted. */
const ENUM = /^[A-Z][A-Z_]+$/;

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: React.ReactNode }) {
  if (typeof children === 'string' && ENUM.test(children)) children = statusText(children);
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.8125rem] leading-5 font-medium whitespace-nowrap ${TONE_CLASSES[tone]}`}>
      {children}
    </span>
  );
}

const ORDER_STATUS_TONE: Record<string, Tone> = {
  PLACED: 'pen',
  ACCEPTED: 'turmeric',
  PREPARING: 'turmeric',
  READY_FOR_PICKUP: 'leaf',
  COMPLETED: 'neutral',
  CANCELLED: 'brick',
};

export function OrderStatusBadge({ status }: { status: string }) {
  return (
    <Badge tone={ORDER_STATUS_TONE[status] ?? 'neutral'}>
      <span aria-hidden className="mr-1.5 inline-block size-1.5 rounded-full bg-current" />
      {statusText(status)}
    </Badge>
  );
}
