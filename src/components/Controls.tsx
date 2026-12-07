import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

export function Button({
  children,
  variant = "",
  icon,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: string;
  icon?: IconName;
}) {
  return (
    <button
      type="button"
      className={`btn ${variant} ${className}`.trim()}
      {...props}
    >
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

export function Badge({
  children,
  tone = "",
}: {
  children: ReactNode;
  tone?: "green" | "amber" | "blue" | "";
}) {
  return <span className={`badge ${tone}`.trim()}>{children}</span>;
}

export function Avatar({
  initials = "YW",
  color = "blue",
}: {
  initials?: string;
  color?: string;
}) {
  return <span className={`avatar ${color}`}>{initials}</span>;
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      {label}
      {children}
      {hint && <small className="helper">{hint}</small>}
    </label>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <h2>{title}</h2>
      <p>{description}</p>
      {action}
    </div>
  );
}
