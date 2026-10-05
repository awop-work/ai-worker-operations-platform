# AWOP-05-10-R74-P: Protocol差分のPR統合検証

- 状態：DONE
- 所有Repository：awop-protocol
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：8b77771
- Integration target：origin/main
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：R66/R68、親R74
- 依存：R66/R68の受け入れ済み契約

## 目的

既存Protocol差分と最新Mainを保持したPR Snapshotを検証する。

## Write Scope

- `.gitignore`
- `runner-api/`
- `tests/`
- `docs/validation/`
- `dist/pr-integration-delivery/`

## 受け入れ条件

- [x] 凍結Protocol group sourceの9ファイルとorigin/mainを保持。既存契約を削除せず新clarifying/intake/task-contract exportをBuildできる。
- [x] `npm run typecheck`、`npm test`、`git diff --check`成功。Source checksumとConsumer向けnpm pack実体をhandoffする。
- [x] 生成物はignore、source/tests/docsは追跡対象。新製品挙動は追加しない。

## 実装メモ

親R74の凍結入力を読む。現在のgroup HEADは最新mainより古いので最新baseの文書も保持する。Worktree Sourceの凍結時hashを確認してから、必要な最新baseファイルだけを反映する。通常Checkoutはread-only。Stage/Commit/Branch操作/外部接続なし。Coordinatorが検証後にCommitし、immutable SHAをConsumerへ渡す。

## Coordinator受入

Unit 117成功・失敗/skip 0、型検査、package公開export、Source/package checksumとdiffを確認。実体は`acceptance-artifacts/pr-delivery-20261005/protocol/final/`へ保持。最新Mainの既存validation文書も保持した。
