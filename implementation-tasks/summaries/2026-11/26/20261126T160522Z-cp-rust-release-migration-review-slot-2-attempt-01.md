# cp-rust-release-migration-review 実行Summary

- Task: cp-rust-release-migration-review
- Worker: slot-2
- Attempt: 94b79bf1-41e6-480e-94ae-94c9a64434aa
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-11-26T16:05:22.871Z

## 実行結果

中央配布の現行マイグレーション検証・切戻し契約を確認した。指定読取範囲内に awop-db の実装・コマンド契約は見当たらず、Rust 側との実差分や互換性は判定できない。以下は移行時に照合すべき現行契約と検証提案である。

## 変更Path

- なし

## 検証

- rg -n 'awop-db' deployment/staging deployment/production scripts/deployment: 一致なし。実装や配布、環境起動、外部接続は行っていない。

## Findings

- 報告（未検証）: 観察: staging・production の remote-preflight.sh は expand-compatible 宣言、schema checksum、重複のない migration 名と checksum を要求する。DB の _prisma_migrations を読み、未完了、未知の適用済み履歴、checksum 不一致、重複を拒否し、rolled-back 行は無視する。履歴がない場合は empty、それ以外は pending または up-to-date として記録する。参照: deployment/staging/remote-preflight.sh:64、deployment/staging/remote-preflight.sh:347、deployment/production/remote-preflight.sh:64、deployment/production/remote-preflight.sh:347。移行時は Rust の履歴表・checksum・失敗状態の意味がこの判定と整合する必要がある。現状のまま履歴方式だけを変更すれば、中央配布は Rust 側の履歴を認識できない。
- 報告（未検証）: 観察: remote-deploy.sh は同じ release、commit、workflow attempt に結び付いた成功済み preflight と pending 名の証拠を要求する。適用直前には Prisma migrate status の終了状態と出力を分類し、失敗・不整合を拒否する。適用は npm run db:migrate、適用後の確認は Prisma migrate status に依存する。参照: deployment/staging/remote-deploy.sh:163、deployment/staging/remote-deploy.sh:778、deployment/staging/remote-deploy.sh:818、deployment/staging/remote-deploy.sh:868、production の同名ファイルの同箇所。提案: awop-db への置換時は、コマンド名だけでなく pending、up-to-date、失敗、不明を区別できる終了状態または構造化結果を配布側で扱い、attempt 証拠と audit の意味を維持する。Rust の出力・終了コードは未確認。
- 報告（未検証）: 観察: pending があり旧 release が存在する場合、migration 前に旧 service を停止し、停止失敗なら適用しない。migration 適用失敗または適用後 status 確認失敗では状態不明として停止を維持し、自動 rollback しない。参照: deployment/staging/remote-deploy.sh:365、deployment/staging/remote-deploy.sh:805、deployment/staging/remote-deploy.sh:830、deployment/staging/remote-deploy.sh:879。提案: Rust コマンドの部分適用や応答喪失も不明状態として扱い、この順序と停止境界を維持する。
- 報告（未検証）: 観察: Control Plane の application rollback は、適用前 status が up-to-date かつ preflight pending が空であること、直前の成功 release 記録と migration 証拠が検証できること、旧 release の Prisma status が現 DB と一致することを条件とする。切戻し後も local/public health と schema status を確認し、失敗時は停止する。DB restore や逆 migration は自動実行しない。参照: deployment/staging/remote-deploy.sh:380、deployment/staging/remote-deploy.sh:411、deployment/staging/remote-deploy.sh:453、deployment/staging/remote-deploy.sh:483、deployment/staging/README.md:100。提案: 旧 release が Prisma を使い、新 release が Rust を使う混在期間も、旧 release 側の status 検証を利用可能にするか、同等の互換性証拠を明示的に設計する。expand-compatible 宣言だけで自動切戻し可能と判断しない。
- 報告（未検証）: 検証提案: scripts/deployment/clean-deploy.test.ts のローカル Host・command fixture を Rust コマンドの結果にも対応させ、空履歴、pending、checksum 不一致、未完了、直前 service 停止失敗、部分適用・status 不明、旧 release の互換／不一致、切戻し後 health・schema 失敗と audit を両環境で確認する。参照: scripts/deployment/clean-deploy.test.ts:217、deployment/staging/README.md:31、deployment/staging/README.md:102。
- 報告（未検証）: 検証提案: 別途承認された使い捨て loopback PostgreSQL で、空 DB→target と prior→target を実際の migration tree で検証し、旧 application と target schema の互換性を別途確認する。現行の専用検証は public schema を削除・再作成するため、この調査では実行していない。また現行ツールは Prisma の tree・lock・runtime に依存し、そのまま Rust の検証には使えない。参照: deployment/staging/README.md:33、deployment/staging/README.md:35、deployment/staging/README.md:46、scripts/deployment/run-local-migration-verification.ts:93、scripts/deployment/run-local-migration-verification.ts:496。

## Follow-up

- 実差分を確定するには、awop-db の対象 revision、サブコマンドの実装・出力・終了コード・履歴管理、および対象プロジェクトの AGENTS.md を含む適切な読取範囲が必要。
