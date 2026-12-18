import { MEDIA_BUCKET } from "../../src/lib/business/media";
import { adminClient, E2E_EMAIL_LIKE, sql } from "./support";

/** Borra todo lo que crearon las pruebas (logos y portadas, pagos del historial de /admin, negocios y usuarios e2e+pw-…). */
export default async function globalTeardown() {
  // Imágenes de los negocios de prueba (Storage no se borra con SQL: por la API, carpeta por carpeta).
  const ids = [
    ...sql(
      `select bm.business_id as id from public.business_members bm join auth.users u on u.id = bm.user_id where u.email like '${E2E_EMAIL_LIKE}' and exists (select 1 from public.businesses b where b.id = bm.business_id and (b.logo_path is not null or b.cover_path is not null))`,
    ).matchAll(/"id":\s*"([0-9a-f-]{36})"/g),
  ].map((m) => m[1]);
  const storage = adminClient().storage.from(MEDIA_BUCKET);
  for (const id of new Set(ids)) {
    const { data } = await storage.list(id);
    if (data?.length) await storage.remove(data.map((f) => `${id}/${f.name}`));
  }

  const out = sql(
    `delete from private.platform_payments where business_id in (select bm.business_id from public.business_members bm join auth.users u on u.id = bm.user_id where u.email like '${E2E_EMAIL_LIKE}');
     delete from public.businesses where id in (select bm.business_id from public.business_members bm join auth.users u on u.id = bm.user_id where u.email like '${E2E_EMAIL_LIKE}');
     delete from auth.users where email like '${E2E_EMAIL_LIKE}';
     select count(*) as quedan from auth.users where email like '${E2E_EMAIL_LIKE}';`,
  );
  const left = /"quedan":\s*(\d+)/.exec(out)?.[1];
  console.log(`\nLimpieza: quedan ${left ?? "?"} usuarios de prueba.`);
}
