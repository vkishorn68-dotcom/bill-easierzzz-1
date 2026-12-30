export const BRAND_LOGO_URL = '/assets/aistudio/bill_easierzzz_216c2532.jpeg';

export function BrandMark({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const dimensions =
    size === 'sm' ? 'h-9 w-12' : size === 'lg' ? 'h-12 w-16' : 'h-10 w-14';

  return (
    <div
      className={`${dimensions} rounded-md bg-black overflow-hidden flex items-center justify-center shrink-0 border border-outline/40`}
    >
      <img
        src={BRAND_LOGO_URL}
        alt="Bill Easierzz"
        className="w-full h-full object-contain"
      />
    </div>
  );
}
