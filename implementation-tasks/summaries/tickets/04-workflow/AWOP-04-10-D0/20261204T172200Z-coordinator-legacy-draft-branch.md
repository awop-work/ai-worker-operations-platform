# AWOP-04-10-D0 手動Draft PRのPushブランチ照合

- Worker: Coordinator
- Attempt: 手動実装・検証
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-04T17:22:00Z

## 実行結果

旧形式の手動Draft PRで、提出されたPush結果のブランチを前段命令と照合する。既存の照合で前段命令を保存済みSnapshotのブランチに結び付けている。Push結果のブランチが欠落・不一致の場合は、後続命令の保存に進まない。

## 変更Path

- `crates/awop-control-plane/src/browser_finalizer_legacy_start.rs`

## 検証

- control-plane `3dc0c73` の作業ツリーを `cargo test --locked --offline -j 2 -p awop-control-plane --lib` でビルドし、`browser_finalizer_read::start::legacy::tests` を実行した。4件成功。ブランチ一致の受理、不一致と欠落の拒否、既存のPush入力の形を確認した。実Git操作と配布版は未検証。
- 期限切れFinalizer割当の再取得は既存の認証済みDB回帰試験で、期限前の再取得拒否、失効Snapshotの拒否、同じRunnerの新Sessionへの再割当、旧Sessionの配送拒否を確認済み。今回は既存の命令発行コードと試験内容を照合した。[Finalizer DB試験記録](../../../2026-12/04/20261204T032111Z-rust-cp-ci-finalizer-suite-coordinator.md)
- `git diff --check` は成功した。

## Findings

- 固定旧版 `26d9455` の `finalizer-push-pr-sequencing-contract.ts` でも、Push結果にブランチが必要で、前段命令と一致しなければDraft PR命令を作らない。現行の通常Webの `task-finalizer-api.ts` は操作種別と期待版を送信する。
- 読み取り専用レビューはWeb呼出元の確認が不足したため部分報告として回収した。Coordinatorが該当箇所を別途確認し、旧形式の検証に変更を限定した。[C6レビュー](../../../2026-12/04/20261204T171534Z-review-c6-finalizer-handover-and-manual-draft-slot-2-attempt-01.md)

## Follow-up

- 修正を含む配布版と、旧形式のHTTPリクエストでの確認が残る。
