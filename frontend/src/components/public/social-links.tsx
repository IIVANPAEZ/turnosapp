import { SOCIALS, type SocialKey } from "@/lib/business/socials";

/** Íconos de las redes, de línea como los de lucide (lucide no trae marcas). */
const ICONS: Record<SocialKey, React.ReactNode> = {
  instagram: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </>
  ),
  tiktok: (
    <>
      <path d="M12.5 3v12.25a3.25 3.25 0 1 1-3.25-3.25" />
      <path d="M12.5 3c.4 2.9 2.3 4.6 5 4.9" />
    </>
  ),
  facebook: <path d="M17 3h-3a4.5 4.5 0 0 0-4.5 4.5V10H7v3.5h2.5V21H13v-7.5h3l.5-3.5H13V7.8a1 1 0 0 1 1-1h3z" />,
};

/**
 * Redes del negocio como botones redondos neutros (un solo acento en la página: el azul de la acción).
 * Sin redes cargadas no se muestra nada.
 */
export function SocialLinks({
  name,
  socials,
}: {
  name: string;
  socials: Partial<Record<SocialKey, string | null>>;
}) {
  const items = SOCIALS.filter((s) => socials[s.key]);
  if (items.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2" aria-label={`Redes de ${name}`}>
      {items.map((s) => (
        <li key={s.key}>
          <a
            href={s.url(socials[s.key]!)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${s.label} de ${name}`}
            title={s.label}
            className="flex size-10 items-center justify-center rounded-full border bg-card text-secondary-foreground transition-colors hover:border-line-strong hover:bg-inset hover:text-foreground"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-[18px]"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {ICONS[s.key]}
            </svg>
          </a>
        </li>
      ))}
    </ul>
  );
}
