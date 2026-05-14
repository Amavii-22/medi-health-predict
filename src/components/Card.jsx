export default function Card({ title, subtitle, children, className = '' }) {
  return (
    <div className={`bg-ink-2 border border-mint-dim rounded-xl p-5 ${className}`}>
      {title && (
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-sm font-bold text-white">{title}</h3>
          {subtitle && <span className="text-xs text-muted">{subtitle}</span>}
        </div>
      )}
      {children}
    </div>
  );
}