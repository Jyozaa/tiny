# Construction decisions

## Recovery

Keep the recovered work in its own commit. Compare against that exact code. Reuse the existing Field index, scene keys, merged Batch draws, assembly addresses and explicit support links. Retain the saved version 1 bay keys as identities. Optional facade coordinates already exist on disk. Resolve legacy offsets when deriving the layout, avoiding mass changes during load. Keep dormant overrides. No new dependencies.
