import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { ACK_WINDOW_MINUTES, TIER_META } from "@/lib/tailsentry";

export const Route = createFileRoute("/methodology")({
  head: () => ({
    meta: [
      { title: "Methodology — TailSentry" },
      {
        name: "description",
        content: "How TailSentry derives risk tiers: seasonal detrending, inverse-velocity acceleration and sensor fusion.",
      },
      { property: "og:title", content: "Methodology — TailSentry" },
      { property: "og:description", content: "Risk tier logic, escalation rules and data sources explained." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AppShell>
      <Methodology />
    </AppShell>
  ),
});

function Methodology() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Monitoring Methodology</h1>
        <p className="text-sm text-muted-foreground">
          Tier assignment is transparent and reproducible: every alert states the rule that fired.
        </p>
      </header>

      <section className="panel p-4">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Risk tiers</h2>
        <ul className="space-y-2 text-sm">
          {Object.entries(TIER_META).map(([key, meta]) => (
            <li key={key} className="rounded border border-border p-3">
              <p className="font-medium">
                {meta.icon} {meta.label}
              </p>
              <p className="text-xs text-muted-foreground">{meta.meaning}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel space-y-3 p-4 text-sm text-muted-foreground">
        <h2 className="text-sm font-semibold uppercase tracking-wide">Signal processing</h2>
        <p>
          <strong className="text-foreground">Seasonal detrending.</strong> Displacement is compared against a
          site-specific seasonal baseline built over at least 12 months. Until the baseline is established, tiers are
          marked provisional.
        </p>
        <p>
          <strong className="text-foreground">Inverse-velocity acceleration.</strong> A Fukuzono inverse-velocity fit on
          the recent velocity series projects a failure window; a converging trend escalates the tier independently of
          absolute displacement.
        </p>
        <p>
          <strong className="text-foreground">Sensor fusion.</strong> InSAR and ground sensors are combined with
          confidence weighting. A satellite signal without corroboration is flagged unconfirmed; two independent sources
          agreeing raise confidence to high.
        </p>
        <p>
          <strong className="text-foreground">Data quality.</strong> Low coherence, missed passes or offline sensors
          degrade confidence and surface a stale-data marker rather than silently holding the last tier.
        </p>
      </section>

      <section className="panel space-y-2 p-4 text-sm text-muted-foreground">
        <h2 className="text-sm font-semibold uppercase tracking-wide">Escalation rules</h2>
        <p>Alert-tier events must be acknowledged within {ACK_WINDOW_MINUTES} minutes or they escalate automatically.</p>
        <p>Emergency-tier events notify the operator, the engineer of record and the regulator simultaneously.</p>
        <p>Resolution requires a written reason and is written to the immutable audit trail.</p>
      </section>
    </div>
  );
}
