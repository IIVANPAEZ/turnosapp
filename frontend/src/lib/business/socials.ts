/**
 * Redes del negocio. Se guarda solo el nombre de usuario (mismo patrón que los CHECK de la base)
 * y el link lo arma la app: nadie puede poner un link cualquiera en su página.
 */
export type SocialKey = "instagram" | "tiktok" | "facebook";

type Social = {
  key: SocialKey;
  label: string;
  /** Nombre de usuario válido en esa red. */
  pattern: RegExp;
  /** Dominios de los links que se aceptan al pegar. */
  hosts: RegExp;
  url: (user: string) => string;
  example: string;
};

export const SOCIALS: Social[] = [
  {
    key: "instagram",
    label: "Instagram",
    pattern: /^[A-Za-z0-9._]{1,30}$/,
    hosts: /^(www\.)?instagram\.com$/,
    url: (u) => `https://www.instagram.com/${u}`,
    example: "@tunegocio",
  },
  {
    key: "tiktok",
    label: "TikTok",
    pattern: /^[A-Za-z0-9._]{2,24}$/,
    hosts: /^(www\.|m\.)?tiktok\.com$/,
    url: (u) => `https://www.tiktok.com/@${u}`,
    example: "@tunegocio",
  },
  {
    key: "facebook",
    label: "Facebook",
    pattern: /^[A-Za-z0-9.]{1,50}$/,
    hosts: /^(www\.|m\.|web\.)?(facebook|fb)\.com$/,
    url: (u) => `https://www.facebook.com/${u}`,
    example: "tunegocio",
  },
];

/**
 * Lo que pegó el negocio → nombre de usuario: "@usuario", "usuario" o el link de su perfil.
 * Devuelve "" si está vacío y null si no se entiende (el formulario muestra el error).
 */
export function parseSocialUser(key: SocialKey, value: string): string | null {
  const social = SOCIALS.find((s) => s.key === key)!;
  let v = value.trim();
  if (!v) return "";
  if (/^(https?:\/\/)?(www\.|m\.|web\.)?[a-z]+\.com\//i.test(v)) {
    try {
      const url = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
      if (!social.hosts.test(url.hostname.toLowerCase())) return null;
      v = url.pathname.split("/").filter(Boolean)[0] ?? "";
    } catch {
      return null;
    }
  }
  v = v.replace(/^@/, "");
  return social.pattern.test(v) ? v : null;
}
