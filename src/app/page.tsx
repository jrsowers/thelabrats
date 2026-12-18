import Link from 'next/link'
import {
  getLeagueOverview, getMatchupsForWeek, getTeamRecords, getLastSync,
  getReigningChampion,
} from '@/lib/league/queries'
import { isSupabaseConfigured } from '@/lib/supabase/server'
import { AppShell } from '@/components/navigation/app-shell'
import { MatchupRow } from '@/components/scoreboard/matchup-row'
import { FieldBackdrop } from '@/components/ui/field-backdrop'
import { DraftCountdown } from '@/components/ui/draft-countdown'
import { SyncStatus } from '@/components/ui/sync-status'
import { Eyebrow, EmptyState, LabSeal, BracketIcon, Tag } from '@/components/ui/primitives'
import { applyLivePreview } from '@/lib/league/preview'
import { lastSelectableWeek } from '@/lib/season/calendar'

export const dynamic = 'force-dynamic'

const TZ = 'America/New_York'

function fmtDate(iso: string | null, opts: Intl.DateTimeFormatOptions = {}) {
  if (!iso) return null
  return new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
    timeZone: TZ, timeZoneName: 'short', ...opts,
  }).format(new Date(iso))
}

export default async function Page({
  searchParams,
}: { searchParams: Promise<{ week?: string; preview?: string }> }) {
  const overview = await getLeagueOverview()

  if (!overview) {
    const configured = isSupabaseConfigured()
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
        <LabSeal size={96} />
        <h1 className="display mt-6 text-3xl">
          {configured ? 'No league data' : 'Setup required'}
        </h1>
        <p className="mt-2 text-sm text-muted">
          {configured
            ? 'The database is reachable but empty. Run an ESPN sync to populate it.'
            : 'Database credentials are not configured for this deployment.'}
        </p>
      </main>
    )
  }

  const params = await searchParams
  const requested = Number(params.week)
  // No ?week= means "wherever the season actually is", from ESPN's
  // mStatus.currentMatchupPeriod — never a hardcoded 1.
  const lastWeek = lastSelectableWeek(overview, overview.currentWeek)
  const week = Math.min(
    Math.max(Number.isFinite(requested) ? requested : overview.currentWeek, 1),
    lastWeek,
  )

  const [records, champion] = await Promise.all([
    getTeamRecords(overview.seasonId, overview.regularSeasonWeeks),
    getReigningChampion(),
  ])
  const [realMatchups, lastSync] = await Promise.all([
    getMatchupsForWeek(week, records, champion),
    getLastSync(),
  ])

  // ?preview=live simulates a Sunday in progress (§16). Decorates rows on the
  // way to the view only — nothing is written, nothing is overwritten.
  const isPreview = params.preview === 'live'
  const matchups = isPreview ? applyLivePreview(realMatchups, week) : realMatchups

  // Refresh only while something can actually change. Polling a finished week
  // costs the viewer battery and us nothing but noise.
  const anyLive = matchups.some((m) => m.status === 'LIVE')
  const anyScheduled = matchups.some((m) => m.status === 'SCHEDULED')
  const shouldAutoRefresh = !isPreview && week === overview.currentWeek && (anyLive || anyScheduled)

  return (
    <AppShell leagueName={overview.leagueName}>
      {/* ---- Header ---- */}
      <header className="relative -mx-4 mb-7 overflow-hidden border-b border-border px-4 pb-6 sm:-mx-6 sm:px-6">
        <FieldBackdrop />
        <div className="relative flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div>
            <Eyebrow>Live Scoreboard · Week {week}</Eyebrow>
            <h1 className="display mt-1.5 text-[40px] sm:text-[52px]">The Lab Rats</h1>
            <p className="mt-1.5 text-sm text-muted">
              {overview.season} season · {overview.teamCount} Contenders · 1 Champion
            </p>
          </div>
          <SyncStatus finishedAt={lastSync?.finished_at} autoRefresh={shouldAutoRefresh} />
        </div>
      </header>

      {/* ---- Preview banner ----
          Simulated data that looks real is worse than no data, so this is
          unmissable and links back out. */}
      {isPreview && (
        <div className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-warn/40 bg-warn-soft px-4 py-3">
          <Tag tone="warn">Preview</Tag>
          <p className="text-[13px] text-muted">
            Simulated scores, so you can see a live Sunday before one happens. Nothing
            here is real and nothing was saved.
          </p>
          <Link
            href={`/?week=${week}`}
            className="ml-auto font-mono text-[10.5px] uppercase tracking-wider text-brand hover:underline"
          >
            Exit preview →
          </Link>
        </div>
      )}

      {/* ---- Draft countdown ---- */}
      {!isPreview && !overview.draftCompleted && overview.draftScheduledAt && (
        <section className="mb-8 overflow-hidden rounded-lg border border-brand/30 bg-brand-soft">
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5 px-5 py-4">
            <div className="min-w-0">
              <Eyebrow className="!text-brand">Draft Day</Eyebrow>
              <div className="display mt-1 text-[26px]">
                {fmtDate(overview.draftScheduledAt, { weekday: 'long' })}
              </div>
            </div>
            <DraftCountdown target={overview.draftScheduledAt} />
          </div>
        </section>
      )}

      {/* ---- Scoreboard ---- */}
      <section>
        {/* Below sm the matchups are standalone cards on the page background,
            so there is nothing left for an outer container to enclose — it
            would just draw a box around a set of boxes. */}
        <div className="sm:overflow-hidden sm:rounded-lg sm:border sm:border-border">
          {/* Week navigation left, playoff shortcut right. A toolbar on mobile,
              the card's header bar from sm up. A gray bar on the gray page
              background reads as nothing at all. */}
          <div className="mb-3 flex items-center justify-between gap-4 px-1 py-1 sm:mb-0 sm:border-b sm:border-border sm:bg-surface-2 sm:px-4 sm:py-2.5">
            <nav className="flex items-center gap-1 sm:gap-2" aria-label="Week selection">
              <Link
                href={`/?week=${Math.max(1, week - 1)}${isPreview ? '&preview=live' : ''}`}
                className={`tap-target flex items-center justify-center gap-1.5 rounded px-1.5 py-1 font-mono text-[10.5px] uppercase tracking-wider sm:px-2 ${
                  week === 1
                    ? 'pointer-events-none text-dim/40'
                    : 'text-muted hover:bg-surface-3 hover:text-text'
                }`}
              >
                <span aria-hidden>←</span>
                <span className="hidden sm:inline">Prev</span>
                <span className="sr-only sm:hidden">Previous week</span>
              </Link>

              <h2 className="display px-1 text-lg tnum sm:px-2">Week {week}</h2>

              <Link
                href={`/?week=${Math.min(lastWeek, week + 1)}${isPreview ? '&preview=live' : ''}`}
                className={`tap-target flex items-center justify-center gap-1.5 rounded px-1.5 py-1 font-mono text-[10.5px] uppercase tracking-wider sm:px-2 ${
                  week === lastWeek
                    ? 'pointer-events-none text-dim/40'
                    : 'text-muted hover:bg-surface-3 hover:text-text'
                }`}
              >
                <span className="hidden sm:inline">Next</span>
                <span className="sr-only sm:hidden">Next week</span>
                <span aria-hidden>→</span>
              </Link>
            </nav>

            <Link
              href="/playoffs"
              className="tap-target flex items-center gap-1.5 rounded px-2 py-1 text-[12px] font-medium text-brand transition-colors hover:bg-brand-soft"
            >
              <BracketIcon size={15} />
              <span className="hidden sm:inline">Playoff Picture</span>
              <span className="sm:hidden">Playoffs</span>
            </Link>
          </div>

          {matchups.length === 0 ? (
            <div className="bg-surface max-sm:rounded-lg max-sm:border max-sm:border-border">
              <EmptyState title={`No matchups scheduled for week ${week}.`} />
            </div>
          ) : (
            <ul className="max-sm:space-y-3 sm:divide-y sm:divide-border">
              {matchups.map((m, i) => (
                <MatchupRow key={m.id} matchup={m} index={i} />
              ))}
            </ul>
          )}
        </div>
      </section>
    </AppShell>
  )
}
