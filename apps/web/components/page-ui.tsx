import type { ReactNode } from "react";

export function PageIntro({
  eyebrow,
  title,
  description,
  children
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <section className="page-intro">
      <span className="eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
      <p>{description}</p>
      {children}
    </section>
  );
}

export function Panel({
  title,
  description,
  children,
  className = ""
}: {
  title: string;
  description?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel ${className}`}>
      <div className="panel-heading">
        <div><h2>{title}</h2>{description && <p>{description}</p>}</div>
      </div>
      {children}
    </section>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action
}: {
  icon: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon" aria-hidden="true">{icon}</span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

export function RewardsDisclosure() {
  return (
    <aside className="disclosure">
      <span className="disclosure-mark">i</span>
      <p><strong>Rewards disclosure.</strong> Rewards are calculated and verified server-side under current system settings and eligibility checks. This experience does not perform on-device mining. A displayed balance is not a guarantee of value or payout; availability and claim requirements can change.</p>
    </aside>
  );
}
