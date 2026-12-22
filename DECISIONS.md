# Decisions

A running log of product and engineering decisions, newest at the bottom.
Each entry: what was decided, and why.

## 2026-12-22 — Local commits until GitHub access for jamesonchain is available

The local `gh` CLI is authenticated as a different account, so `jamesonchain/scout`
cannot be created or pushed to yet. Work continues with one small commit per
change. Once access exists, commits are pushed one at a time in order
(`git push origin <sha>:refs/heads/main` per commit) so history and CI see each
commit individually.
