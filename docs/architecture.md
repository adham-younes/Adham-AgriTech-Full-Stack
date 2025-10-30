# Field Data Hub Architecture

The Field Data Hub orchestrates agronomic intelligence across the platform by normalising every stream of telemetry into a single geometric model. The hub acts as the canonical interface for crop monitoring, irrigation, alerting and collaboration experiences.

## The Four Pillars

### 1. Ingestion
* **Sources:** OpenWeather data, Copernicus Sentinel-2 imagery, on-field irrigation telemetry and historical records persisted in Supabase (`crop_monitoring`, `weather_data`, `irrigation_systems`).
* **Gateway:** `lib/hub/field-data-hub.ts` captures raw feeds through dedicated service adapters (`lib/services/weather.ts`, `lib/services/copernicus.ts`) and the Supabase repositories.
* **Governance:** SQL policies in `scripts/013_create_field_collaborations.sql` extend the shared schema, providing secure collaboration objects that can be audited alongside agronomic data.

### 2. Intelligence
* **Normalization:** Weather, satellite and sensor snapshots are harmonised into the `FieldSummary` domain before analytics are surfaced. Each summary records vegetation indices, historical timelines and ingestion freshness metadata.
* **Feedback loop:** Every summary includes an `ingestion.feedbackLoop` array that documents how insights flow from data capture into human action, enabling UI components to render the closed loop visually.

### 3. Services
* **Hub APIs:**
  * `app/api/field-data/summary/route.ts` returns the aggregated summary for dashboards and automation workflows.
  * `app/api/field-data/alerts/route.ts` exposes shared alerts with acknowledgement workflows.
  * `app/api/field-data/collaboration/route.ts` persists shared notes, imagery and alerts that enrich the data model.
* **Service contracts:** Typed responses (`FieldDataHubSummary`, `HubAlert`, `CollaborationEntry`) ensure downstream services can reuse the hub consistently across server and client boundaries.

### 4. User Experience
* **Dashboards:** Crop monitoring, irrigation and notifications pages call the hub endpoints instead of mixing direct Supabase queries. Collaboration timelines, alert escalation and ingestion status visualisations keep consultants and farmers aligned in real time.
* **Collaboration:** Notes, media uploads and shared alerts reference the same hub model, so every human intervention feeds back into the agronomic state.

## CI/CD and Infrastructure Alignment
* **Pipelines:** GitHub Actions (or the preferred CI system) run linting and tests on every pull request to guarantee contracts around `lib/hub/field-data-hub.ts` remain intact. Database migrations inside the `scripts/` directory are applied as part of deployment.
* **Environment:** Environment variables (OpenWeather, Supabase service role) power the ingestion layer; infrastructure as code should provision secrets, storage buckets and Supabase policies before rolling out the hub services.
* **Observability:** Because the hub centralises data flow, logging and tracing can instrument the API routes once to obtain end-to-end visibility from ingestion through UX.

This layered approach guarantees that ingestion, intelligence, services and UX stay in sync while CI/CD pipelines and cloud infrastructure provide the guardrails for rapid iteration.
