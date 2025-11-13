## Product Requirements Document (PRD): Agent Module

### 1. Overview
The Agent module enables real-estate sales agents to discover, promote, and manage property projects and associated leads from mobile (Android first, then iOS) and web. It is implemented as a mobile-first React (Vite) app packaged via Capacitor, with Supabase providing authentication, database, storage, and Row Level Security (RLS).

### 2. Goals and Non‑Goals
- **Goals**
  - Deliver a mobile-friendly Agent experience for project discovery and promotion.
  - Allow Agents to manage opt-in preferences per project for receiving promotions.
  - Provide an Agent promotions feed (global and project-specific) with a detailed view and share.
  - Enable Agents to view projects, units, basic details, and create/manage leads (per existing flows).
  - Maintain security and data isolation via RLS.
  - Provide offline resilience cues and guardrails (session persistence, network checks).
- **Non‑Goals**
  - Developer/Admin content creation and moderation (already implemented elsewhere).
  - Complex CRM workflows (e.g., multi-stage pipelines beyond current leads scope).
  - Full offline-first data sync (beyond basic offline guards and user messaging).

### 3. Target Users and Personas
- **Primary Persona: Field Sales Agent**
  - Needs quick access to projects and promotions while on the move.
  - Shares promotions with prospects and captures leads.
  - Expects fast navigation, simple opt-in/out, and clear call-to-actions.
- **Secondary Persona: Sales Team Lead**
  - Monitors adoption and lead creation rates (analytics out-of-scope for v1 UI; data collected for later dashboards).

### 4. Scope Summary
- Authentication and session management (Supabase Auth).
- Agent dashboard and navigation (mobile-first bottom navigation).
- Projects list and details (including units and key facts summarized).
- Promotions:
  - Promotions feed for Agents (global and per-project filters).
  - Promotion details with share action.
  - Per-project opt-in preference for receiving promotions.
- Leads basics (view/create as per existing flows, with status filter fix applied).
- Settings basics (language, notifications – minimal for v1).

### 5. Functional Requirements

#### 5.1 Authentication
- Agents can sign in/out using Supabase Auth (email/password).
- Sessions persist across app restarts.
- If offline, show an “Offline – retry” state and do not log the user out unexpectedly.

Acceptance Criteria:
- Successful sign-in navigates to Agent home.
- On token expiry or invalid session, prompt sign-in and display a non-blocking error message.

#### 5.2 Navigation and Layout (Mobile-first)
- Bottom navigation visible on all primary screens, fixed to bottom, touch-friendly.
- All primary lists use a single-column layout on narrow screens.
- Screen-safe area respected (no content under bottom nav).

Acceptance Criteria:
- Pages fit on common Android devices without horizontal scrolling.
- Bottom bar remains visible and tappable; no hover-only affordances.

#### 5.3 Projects
- Agents can browse all accessible projects.
- Project details show key information (name, location, brief, hero image if available).
- From project details, Agents can:
  - Toggle “Promote this Project” opt-in (see Promotions).
  - Navigate to units or promotions filtered by this project.

Acceptance Criteria:
- Projects list renders single-column on mobile.
- Project detail loads fast (<1.5s on median connection) and shows opt-in state.

#### 5.4 Promotions (Agent)
- Promotions feed shows a list of active promotions filtered by:
  - Optional `projectId` query parameter.
  - Time window: now within promotion start/end window if configured.
  - Status: Active/Published promotions only.
  - RLS ensures Agents see only allowed items; include global (no project) promotions when filtering by project.
- Agents can open a promotion to see the details view:
  - Title, description, images/media if present.
  - Share button (system share sheet via Capacitor Share or Web Share API).
- Per-project opt-in:
  - Agents can set `promotion_opt_in` for each project.
  - Default is true (opted-in), but UI should reflect the actual stored preference.

Data
- Table: `promotions` (RLS: Agents can SELECT active/in-window promotions).
- Table: `agent_promotion_preferences`:
  - PK: `(employee_id, project_id)`
  - Columns: `promotion_opt_in` (boolean), timestamps.
  - RLS: Agents can SELECT/INSERT/UPDATE their own records only (via `employees.user_id = auth.uid()`).

Service Contracts (logical)
- listPromotions(params):
  - Input: `projectId?: string`, `limit?: number`, `cursor?: string`
  - Behavior: Return promotions that are active and allowed, include global when filtering by project.
- getPromotion(promotionId: string):
  - Return a single promotion if accessible.
- getProjectOptIn(employeeId: string, projectId: string):
  - Return `{ promotion_opt_in: boolean } | null`.
- setProjectOptIn(employeeId: string, projectId: string, optIn: boolean):
  - Upsert preference; RLS restricts to current agent’s employee record.

Acceptance Criteria:
- Promotions feed loads items relevant to the Agent, honoring RLS and time window.
- When filtering by `projectId`, global promotions are included.
- Toggling opt-in updates state persistently and immediately reflects in UI.
- “View all promotions” option appears if a project-filtered view is empty.

#### 5.5 Leads (Agent)
- Agents can view and create leads per existing flows.
- Filters include status; choosing “All” does not apply a Supabase filter (avoids `status=eq.all` error).

Acceptance Criteria:
- Selecting “All” returns all leads without 400 errors.
- Creating a lead shows success, displays in list, and respects RLS constraints.

#### 5.6 Sharing
- Share promotion from the details page using:
  - Capacitor Share (native) on mobile apps.
  - Web Share API on supported browsers; otherwise present a copy-link fallback.

Acceptance Criteria:
- Tapping “Share” opens the system share sheet on Android.
- If unavailable, UI provides a graceful fallback (copy link with toast/snackbar).

#### 5.7 Notifications (v1 minimal)
- The opt-in toggle is primarily for filtering the Agent’s promotions feed relevance and future notification channels.
- Push notifications are out of scope for v1 but data model supports later addition.

Acceptance Criteria:
- Toggling opt-in updates preference for that project without requiring a page reload.

### 6. Information Architecture and Navigation
- Bottom tabs (example; final copy subject to UX):
  - Home
  - Projects
  - Promotions
  - Leads
  - Profile/More (optional staging area for settings)
- Routes:
  - `/mobile/agent/promotions` (feed, optional `?projectId=UUID`)
  - `/mobile/agent/promotion/:promotionId` (details)
  - `/mobile/agent/projects` (list)
  - `/mobile/agent/project/:projectId` (details + opt-in toggle)
  - `/mobile/agent/leads` (list, filters)

### 7. Data and Security
- RLS Enforcement (key examples)
  - `promotions`: Agents can SELECT active/in-window promotions that belong to their organization or are global per policy.
  - `agent_promotion_preferences`: Agent can SELECT/INSERT/UPDATE rows where `employee_id` maps to `auth.uid()`.
  - Leads/Projects/Units remain under existing RLS and role checks.
- Privacy
  - Only minimal PII is displayed to the Agent based on role and RLS.
  - Auditability for preference changes (timestamps).

### 8. Non‑Functional Requirements
- Performance
  - P50 list loads under 1.5s on 4G; detail pages under 1s after list load.
  - Images lazy-loaded; file uploads use sane optimizations from `fileService`.
- Reliability
  - Basic offline guards: detect `navigator.onLine`, preserve session, retry guidance.
- Usability
  - Single-column on small screens; large touch targets.
  - Clear feedback on actions (toggle, share, create lead).
- Accessibility
  - Color contrast for key actions.
  - Labels for icons; support dynamic type where possible.
- Internationalization
  - Content strings routed through a future i18n layer; labels collected centrally (v1 may be EN-only).

### 9. Edge Cases and Error Handling
- Offline during data fetch: show banner/state, allow manual retry.
- RLS denial: show friendly “Not authorized/Not available” and avoid exposing IDs.
- Empty filtered promotions (e.g., opted-out-all + project filter): show CTA to “View all promotions”.
- Share not supported: show copy-link fallback with success toast.
- Session expired: soft-logout cue with redirect to sign-in and message.

### 10. Analytics and KPIs
- Events (instrumentation hooks to be added later):
  - Promotion viewed, Promotion shared, Opt-in toggled, Lead created.
- KPIs:
  - Daily/Weekly Active Agents (DAA/WAA).
  - Promotion opt-in rate per project.
  - Promotion share rate and click-through (if tracked downstream).
  - Lead creation rate and conversion by source (if available).

### 11. Dependencies
- Capacitor (Android first), Android Studio/Gradle for builds.
- Supabase (Auth, DB, Storage, RLS).
- React Router for navigation; TypeScript; Vite build.

### 12. Release Plan
- v1 (Android debug/distribution via APK):
  - Promotions feed/details, per-project opt-in, share; projects/units basic; leads basic; RLS policies in place.
- v1.1:
  - Incremental performance and analytics hooks.
- iOS parity to follow once Android stabilizes.

### 13. Acceptance Criteria (Summary)
- Mobile app installs and opens to Agent home, bottom nav present.
- Projects list/details render single-column with opt-in toggle visible.
- Promotions feed shows accessible items; project filtering includes global promotions.
- Promotion details show action to Share with successful system sheet on Android.
- Opt-in persists per project and updates UI without full reload.
- Leads “All” filter returns results without 400 errors.
- No P0 accessibility, performance, or reliability regressions.

### 14. Open Questions / Future Considerations
- Push notifications integration timeline and provider.
- Deeper analytics pipelines (attribution for promotion shares).
- Advanced lead management (stages, assignments, activities).
- Saved searches/favorites for projects or promotions.





