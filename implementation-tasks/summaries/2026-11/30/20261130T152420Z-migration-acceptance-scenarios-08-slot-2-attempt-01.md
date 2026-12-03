# migration-acceptance-scenarios-08 実行Summary

- Task: migration-acceptance-scenarios-08
- Worker: slot-2
- Attempt: 83eabdbd-b6c6-4c71-b114-2958813bfa4b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:24:20.484Z

## 実行結果

AC-17とAC-20の一部を固定版のコードと既存比較記録で照合した。AC-20の確認コードAPIに移植差を確認したが、両ACの全条件について旧本番経路、配布Rust経路、試験対応を追跡できていないため、全数調査の受入条件は未達成。

## 変更Path

- なし

## 検証

- git show / git ls-tree と対象文書の読み取り: Control Planeの旧版26d9455とRust版81a55d6を参照。実行テスト、実VPS、実S3、VM、GitHub操作は行っていない。

## Findings

- 報告（未検証）: 【AC-20・確認した通常APIの差】旧Control Plane 26d9455の src/app/api/invites/[token]/confirmation-code/route-implementation.ts:91 は空本文を初回発行として扱い、再発行指定に reissue と旧別名 resend の両方を受け付ける。配布Rust 81a55d6の crates/awop-control-plane/src/browser_invites.rs:225 は本文をJSONとして解析し、crates/awop-control-plane/src/invite_issue.rs:126 は未知フィールドを拒否し reissue のみを定義する。従って旧形式の空本文または resend を送る利用側には差がある。旧コードがこれを受理することと、現行Webがその形式を通常送信することは別であり、後者は未確認。
- 報告（未検証）: 【AC-20・共通する受諾条件の一部】旧版 src/control-server/invite/invite-acceptance.ts:145,281,312 は発行者が現在も有効なProject Adminか確認し、確認コード検証とメンバー作成を行う。Rust版 crates/awop-control-plane/src/invite_accept.rs:251,277,287,297 は未使用・未期限切れ招待と有効な発行者Adminを照合し、メンバー作成と招待の使用済み更新を行う。これらの抜粋だけでは、期限、取消し、再発行、別GitHubアカウントによる再利用や競合の全条件で同等とは判断できない。
- 報告（未検証）: 【AC-20・試験範囲】旧版 tests/integration/awop-invite-production-composition.test.ts:127,172,233,260 はDBが利用可能な場合に正常受諾、配送失敗後の再発行、非Admin、既存メンバーを試験する。既存比較記録 docs/migrations/rust/2026-11-30-parity/additional-http-cases.tsv:2 は現行形式で発行201、確認コード200、受諾200・メンバー1件、受諾再送404が両版で一致したと記録する。これは今回の再実測ではなく、外部OAuthや実メール配送の検証でもない。旧形式の差を試験専用の挙動とは断定していない。
- 報告（未検証）: 【AC-17・復元世代と失効】旧Control Plane 26d9455の src/control-server/backup/backup-restore.ts:267,316 は復元前の世代を下限とする世代更新と、Browser Session、Runner状態、Execution、Lease、Queue、Commandの失効処理をトランザクションで呼ぶ。Rust 81a55d6の crates/awop-control-plane/src/restore.rs:57,70,88,101,105,124 は世代を更新し、Session、Credential、Execution、Lease、Queue、Commandを更新する。同ファイル:146,184,209 は実行中TaskをWAITINGへ移し、Executionを無効化する。これらは処理単位の比較であり、復元から再認証、旧Result・Event・Artifact・Git報告拒否までの本番経路全体の同等性を証明しない。
- 報告（未検証）: 【AC-17・Backup保持の比較範囲】旧版 src/control-server/backup/backup-retention.ts:24 は保持5世代と12時間間隔を定義する。Rust版 crates/awop-control-plane/src/backup_schedule.rs:13,48,51,55,59,64 は期限判定後にcaptureを保存し、整合性検査後に保持処理を行う。定数と処理の存在だけでは、本番での定期起動、障害通知、外部保存、削除記録の再適用やRPOを実証できない。
- 報告（未検証）: 【AC-17・既存試験と限界】旧版 tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts:123 に復元世代失効の結合試験がある。移植比較記録 docs/migrations/rust/2026-11-30-parity/ignored-control-plane-ci.tsv:7 はRustの保存世代・保持試験と同:8 の旧Browser Sessionが残らない復元試験をCI明示実行の対象外と記録する。実S3からの隔離復元等は今回未検証で、docs/migrations/rust/compatibility-matrix.md:125,139 もローカル模擬と切替前の外部バックアップ復元確認を区別している。
- 報告（未検証）: 【正式に延期した範囲】docs/dev/task-workflow-phase1-delivery-20261009.md:19,21 はMap同期とFinalizer監査保存の拡充を次フェーズへ送り、Map未同期だけではDONEを止めないと明記する。これはAC-17の復元後の照合や失効全体を延期した根拠にはならない。
- 報告（未検証）: 【読取範囲の限界】Runner、Protocol、Webを含む指定範囲の全入口・全テストは追跡していない。特にRunner再認証と配布条件、削除記録の復元、失効後の各入力拒否、招待の期限・取消し・再発行・競合は未確認。旧試験にしか存在しない動作を網羅的に分類するだけの証拠も収集できていない。

## Follow-up

- AC-17の復元後照合、旧入力拒否、Runner再認証、Backupの本番接続と対応試験を、指定固定版で入口から永続化まで追跡する。
- AC-20の期限、取消し、確認コード再発行、発行者権限失効、別アカウント再利用と競合について、旧本番構成とRustのコード・試験を条件別に照合する。
