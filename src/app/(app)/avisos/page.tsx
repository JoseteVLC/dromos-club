import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import { getNotices } from "@/lib/notifications";
import { MEDAL_BY_CODE } from "@/lib/medals";
import { MedalBadge } from "@/components/medal-badge";
import { Icon } from "@/components/icon";
import { BackLink } from "@/components/back-link";


export default async function AvisosPage() {
  const { supabase, user } = await requireUser();
  const { t, locale } = await getI18n();
  const { items, seen } = await getNotices(supabase, user.id, 60);

  // Marcar como vistos
  await supabase.from("profiles").update({ notifications_seen_at: new Date().toISOString() }).eq("id", user.id);

  return (
    <div className="space-y-5">
      <BackLink href="/" preferHistory>{t("Volver")}</BackLink>
      <h1 className="h-title text-5xl">{t("Avisos")}</h1>
      {items.length === 0 ? (
        <p className="card p-6 text-center text-muted">{t("Aquí verás todo lo que te llegue: comentarios, reacciones, mensajes, medallas y nuevos seguidores.")}</p>
      ) : (
        <ul className="card divide-y divide-line">
          {items.map((n) => {
            const isNew = n.at > seen;
            if (n.kind === "medal") {
              const m = MEDAL_BY_CODE.get(n.code);
              if (!m) return null;
              return (
                <li key={n.id}>
                  <Link href="/medallas" className={`flex items-center gap-3 p-4 ${isNew ? "bg-accent/10" : ""}`}>
                    <MedalBadge medal={m} unlocked size={44} />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-sm">
                        {t("¡Medalla desbloqueada!")} <b>{t(m.name)}</b>
                        {m.reward && <Icon name="gift" size={14} className="ml-1" />}
                      </div>
                      <div className="text-xs text-muted">
                        {t(m.desc)}
                        {isNew && <span className="ml-2 font-semibold text-accent">{t("Nuevo")}</span>}
                      </div>
                    </div>
                  </Link>
                </li>
              );
            }
            // Retos, mensajes, anuncios y seguidores: mismo formato (icono, quién, qué y cuándo)
            if (n.kind === "challenge" || n.kind === "caccept" || n.kind === "message" || n.kind === "announce" || n.kind === "follow") {
              const href =
                n.kind === "challenge" || n.kind === "caccept"
                  ? `/retos/${n.challengeId}`
                  : n.kind === "follow"
                    ? `/atleta/${n.userId}`
                    : n.kind === "message" && !n.toMe && n.threadUserId
                      ? `/mensajes/${n.threadUserId}`
                      : "/mensajes";
              const icon = n.kind === "follow" ? "👋" : n.kind === "announce" ? "📣" : n.kind === "message" ? "✉️" : "⚔️";
              const what =
                n.kind === "challenge"
                  ? t("te ha retado")
                  : n.kind === "caccept"
                    ? t("ha aceptado tu reto")
                    : n.kind === "follow"
                      ? t("ha empezado a seguirte")
                      : n.kind === "announce"
                        ? t("ha publicado un anuncio")
                        : n.toMe
                          ? t("te ha escrito")
                          : t("ha escrito al equipo");
              const text = n.kind === "challenge" || n.kind === "caccept" ? n.title : n.kind === "follow" ? "" : n.body;
              return (
                <li key={n.id}>
                  <Link href={href} className={`flex gap-3 p-4 ${isNew ? "bg-accent/10" : ""}`}>
                    <span className="text-xl">{icon}</span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-sm">
                        <b>{n.who || t("Alguien")}</b> <span className="text-muted">{what}</span>
                      </div>
                      {text && <p className="line-clamp-2 text-[15px]">{n.kind === "challenge" || n.kind === "caccept" ? text : `“${text}”`}</p>}
                      <div className="text-xs text-muted">
                        {new Date(n.at).toLocaleString(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" })}
                        {isNew && <span className="ml-2 font-semibold text-accent">{t("Nuevo")}</span>}
                      </div>
                    </div>
                  </Link>
                </li>
              );
            }
            const wod = n.wod ?? t("un WOD");
            if (n.kind === "wcomment" || n.kind === "wcreaction")
              return (
                <li key={n.id}>
                  <Link href={`/wod/${n.wodId}#dudas`} className={`flex gap-3 p-4 ${isNew ? "bg-accent/10" : ""}`}>
                    {n.kind === "wcomment" ? <Icon name="question" size={20} /> : <span className="text-xl">{n.emoji}</span>}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-sm">
                        <b>{n.who || t("Alguien")}</b>{" "}
                        <span className="text-muted">
                          {n.kind === "wcomment" ? t("ha respondido en las dudas de {wod}", { wod }) : t("ha reaccionado a tu comentario en las dudas de {wod}", { wod })}
                        </span>
                      </div>
                      <p className={n.kind === "wcomment" ? "line-clamp-2 text-[15px]" : "line-clamp-1 text-sm text-muted"}>“{n.body}”</p>
                      <div className="text-xs text-muted">
                        {new Date(n.at).toLocaleString(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" })}
                        {isNew && <span className="ml-2 font-semibold text-accent">{t("Nuevo")}</span>}
                      </div>
                    </div>
                  </Link>
                </li>
              );
            return (
              <li key={n.id}>
                <Link href={`/r/${n.resultId}`} className={`flex gap-3 p-4 ${isNew ? "bg-accent/10" : ""}`}>
                  {n.kind === "comment" ? <Icon name="comment" size={20} /> : <span className="text-xl">{n.emoji}</span>}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-sm">
                      <b>{n.who || t("Alguien")}</b>{" "}
                      <span className="text-muted">
                        {n.kind === "reaction"
                          ? t("ha reaccionado a tu resultado en {wod}", { wod })
                          : n.kind === "creaction"
                            ? t("ha reaccionado a tu comentario en {wod}", { wod })
                            : t(n.onMine ? "ha comentado tu resultado en {wod}" : "ha respondido en {wod}", { wod })}
                      </span>
                    </div>
                    {n.kind === "comment" && <p className="line-clamp-2 text-[15px]">“{n.body}”</p>}
                    {n.kind === "creaction" && <p className="line-clamp-1 text-sm text-muted">“{n.body}”</p>}
                    <div className="text-xs text-muted">
                      {new Date(n.at).toLocaleString(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" })}
                      {isNew && <span className="ml-2 font-semibold text-accent">{t("Nuevo")}</span>}
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
