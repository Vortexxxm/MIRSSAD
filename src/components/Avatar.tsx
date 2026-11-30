import type { Member } from "../types";

export function Avatar({
  member,
  size = "md",
  className = "",
}: {
  member: Member;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const firstName = member.nameAr;
  return (
    <span
      className={`avatar avatar--${member.tone} avatar--${size} ${className}`}
      title={firstName}
      aria-label={firstName}
    >
      <span className="avatar__initial">{firstName.slice(0, 1)}</span>
      <span className="avatar__glint" aria-hidden="true" />
    </span>
  );
}

export function MemberName({
  member,
  lang,
  className = "",
}: {
  member: Member | undefined;
  lang: "ar" | "en";
  className?: string;
}) {
  if (!member) return <span className={className}>{lang === "ar" ? "عضو العائلة" : "Family member"}</span>;
  return <span className={className}>{lang === "ar" ? member.nameAr : member.nameEn}</span>;
}
