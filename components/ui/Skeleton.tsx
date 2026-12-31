interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = '' }: SkeletonProps) {
  return <div className={`motion-safe:animate-pulse rounded-md bg-paper-muted ${className}`} aria-hidden="true" />;
}
