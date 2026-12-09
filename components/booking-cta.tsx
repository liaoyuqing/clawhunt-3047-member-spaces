import Link from 'next/link';

interface BookingCtaProps {
  slug: string;
  name: string;
}

export default function BookingCta({ slug, name }: BookingCtaProps) {
  return (
    <div className="booking-cta">
      <Link
        className="booking-cta__button"
        href={`/visit?space_slug=${encodeURIComponent(slug)}`}
        data-testid="booking-visit"
      >
        预约参观
      </Link>
      <span className="booking-cta__hint">将为「{name}」预约参观</span>
    </div>
  );
}
