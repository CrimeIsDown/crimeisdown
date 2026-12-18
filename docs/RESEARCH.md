# Private transcript research

On /transcripts/search, save a search with a neutral name. Select its private timeline and add calls from any results. Reopen from Saved Searches to rerun the existing rolling search. The filters still follow the current month and omit the date range. Each citation keeps its original archive month, exact indexed second, talkgroup, system, delay flag and call ID. Times appear in Chicago time, adjusted for the existing 30-minute delay indicator.

Open a citation to check the highlighted call ID and listen using existing playback when available. Check the ID even if the same channel has multiple calls in that second. The server validates the shape of a bookmark, not the authenticity of the call. Source availability and transcripts can change. Treat automated transcripts as leads. No transcript text, audio files, playback URLs, locations or personal notes are stored in the timeline.

## Storage and rollout

The reflected database needs one nullable column. Review this additive MySQL change separately on a disposable copy before rollout. The application never runs DDL.

```sql
ALTER TABLE saved_searches ADD COLUMN timeline MEDIUMTEXT NULL;
```

Restart API workers after the schema change to refresh reflection. Existing rows start empty. Without the column, saved searches still work and timeline edits return 503. Only the entitled owner's private listing and timeline edits return citations. Never promote a private search to global. Deleting a search or account removes its timelines. The limit is 100 distinct archive and call ID pairs per search. For rollback, disable timeline edits and preserve the column until data retention is reviewed. Avoid running older API versions that serialize arbitrary saved-search columns with populated timelines.

## Follow-up

1. Trial a manual “new since last review” filter with fixtures and a per-search checkpoint. Handle delayed arrivals and month boundaries before considering recurring monitoring. Respect the existing notification entitlement and require separate opt-in before any delivery.
2. For exports, first verify each citation against the source, check current entitlement, and preview a redacted, metadata-only selection. Exclude personal details and audio. Require explicit rights review before any media redistribution.
3. Keep sharing disabled until recipient authorization, expiry, revocation, attribution and privacy review are implemented. Never publish the saved query, underlying credentials or raw playback links.
