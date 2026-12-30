import { IconAlertCircle, IconAlertTriangle, IconCircleCheck } from '@tabler/icons-react';

interface ErrorMessageProps {
  title?: string;
  message: string;
  tone?: 'error' | 'warning' | 'success';
  className?: string;
}

export function ErrorMessage({
  title,
  message,
  tone = 'error',
  className = '',
}: ErrorMessageProps) {
  const styles =
    tone === 'success'
      ? {
          wrap: 'bg-[var(--color-success-soft)] border-[#b7e1c8] text-[#115e35]',
          Icon: IconCircleCheck,
          label: title || 'Verified',
          role: 'status' as const,
        }
      : tone === 'warning'
      ? {
          wrap: 'bg-[var(--color-warning-soft)] border-[#f2d29b] text-[#7c3e06]',
          Icon: IconAlertTriangle,
          label: title || 'Attention',
          role: 'alert' as const,
        }
      : {
          wrap: 'bg-[var(--color-error-soft)] border-[#f5c0c0] text-[#a11b1b]',
          Icon: IconAlertCircle,
          label: title || 'Unable to proceed',
          role: 'alert' as const,
        };

  const { Icon } = styles;

  return (
    <div
      role={styles.role}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed animate-spring-pop ${styles.wrap} ${className}`}
    >
      <Icon size={20} stroke={1.75} className="shrink-0 mt-0.5" aria-hidden="true" />
      <div className="min-w-0">
        <p className="font-semibold text-[13px] leading-snug">{styles.label}</p>
        <p className="mt-0.5 text-[13px] leading-snug opacity-95">{message}</p>
      </div>
    </div>
  );
}
