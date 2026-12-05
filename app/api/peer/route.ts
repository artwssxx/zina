import { aiRoute, BadRequest, localeOf } from "@/lib/ai/route";
import { comparePeer, generatePeer, PEER_KEYS, type PeerScores } from "@/lib/ai/peer";
import type { ConceptCtx } from "@/lib/ai/check";

export const maxDuration = 60;

interface Body {
  action?: "generate" | "compare";
  concept?: ConceptCtx;
  material?: string;
  locale?: string;
  /** generate: questions already shown in this session, so the next one differs */
  avoid?: string[];
  peer_id?: string;
  sealed?: string;
  learner?: { scores?: Record<string, unknown>; comment?: string };
}

export async function POST(req: Request) {
  return aiRoute<Body>(
    req,
    async (b) => {
      const locale = localeOf(b.locale);
      if (!b.concept?.title) throw new BadRequest("concept_required");
      const concept: ConceptCtx = {
        title: String(b.concept.title).slice(0, 300),
        explanation: String(b.concept.explanation ?? "").slice(0, 4000),
        key_points: (b.concept.key_points ?? []).slice(0, 12),
        misconceptions: (b.concept.misconceptions ?? []).slice(0, 8),
      };

      if (b.action === "generate") {
        const avoid = (Array.isArray(b.avoid) ? b.avoid : []).slice(-6).map((q) => String(q).slice(0, 300));
        return generatePeer({ concept, material: String(b.material ?? ""), locale, avoid });
      }

      if (b.action === "compare") {
        if (typeof b.peer_id !== "string" || !b.peer_id || typeof b.sealed !== "string" || !b.sealed) {
          throw new BadRequest("peer_required");
        }
        const scores = {} as PeerScores;
        for (const k of PEER_KEYS) {
          const v = Number(b.learner?.scores?.[k]);
          if (!Number.isInteger(v) || v < 0 || v > 2) throw new BadRequest("scores_required");
          scores[k] = v;
        }
        return comparePeer({
          peerId: b.peer_id.slice(0, 100),
          sealed: b.sealed,
          learner: { scores, comment: String(b.learner?.comment ?? "").slice(0, 2000) },
          concept,
          locale,
        });
      }

      throw new BadRequest("bad_action");
    },
    { limit: 20 },
  );
}
