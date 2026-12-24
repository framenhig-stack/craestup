export default function BrandLogo() {
  return (
    <span className="inline-flex min-w-0 items-center gap-2" aria-label="CraestUp">
      <svg aria-hidden="true" viewBox="0 0 40 40" className="h-9 w-9 shrink-0 sm:h-10 sm:w-10">
        <defs>
          <linearGradient id="craestup-logo-gradient" x1="5" y1="33" x2="34" y2="7" gradientUnits="userSpaceOnUse">
            <stop stopColor="#4F46E5" />
            <stop offset="1" stopColor="#6366F1" />
          </linearGradient>
        </defs>
        <path d="M5.5 31.5h8v-7h7v-7h7v-7" fill="none" stroke="url(#craestup-logo-gradient)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5" />
        <path d="m25.5 10.5 2-5 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#F59E0B" />
      </svg>
      <span className="whitespace-nowrap">Craest<span className="text-indigo-600">Up</span></span>
    </span>
  );
}
