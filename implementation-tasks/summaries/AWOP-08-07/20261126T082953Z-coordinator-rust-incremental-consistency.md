# AWOP-08-07 実行Summary

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T08:29:53Z

## 実行結果

増分解析、検証 Snapshot、Verified Impact、Remote 統合証跡を照合し、Map を適用できる場合、承認が必要な場合、部分解析から再試行する場合を判定する処理を Rust に移した。Commit と Remote の両方の内容を検証し、ダイジェストが異なる場合は適用可としない。

## 変更Path

- `crates/awop-control-plane/src/map_incremental_consistency.rs`
- `crates/awop-control-plane/src/{integration_evidence,lib,runner_lease_command,runner_session}.rs`

## 検証

- オフラインで workspace 書式と Clippy、局所テスト3件が成功。
- 旧 Verified Impact と同じ材料から算出したダイジェストを照合。正常、別 Remote Commit、Impact の変更、壊れた Manifest、Manifest がない旧証跡、Node 未確認、Rename、部分解析、不正なパスを検証した。

## Findings

- 先行の担当試行は Rust の起動時に止まり、変更がなかった。Coordinator がオフラインでビルド・検証した。
- 照合条件の根拠は旧 `src/control-server/analysis/incremental-consistency.ts` と `src/control-server/analysis/task-impact.ts`。旧版は Scalar のみの統合証跡を読み取るが、適用条件を満たさない。

## Follow-up

- スナップショットと同じ合成データで、現在の権限・世代・版を再照合してから DB に確定する経路を移す。
