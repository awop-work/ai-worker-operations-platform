# AWOP-09-09: Secret検査、隔離、伏字、再送

- 状態：DONE
- 優先度：P0
- 見積もり：12人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.3
- 対応AC：AC-10、AC-21
- 依存：AWOP-05-05、AWOP-09-08

## 目的

Control Serverへ送る全ArtifactをLocal Runnerで検査し、Secret候補や検査不能データの送信を止める。

## 対象

- [x] 自動Artifactと手動添付を送信直前に検査する
- [x] 検出または検査失敗したデータをRunner内へ隔離する
- [x] 伏字後のPreview、再検査、再送を実装する

## 対象外

- Repository全体のScan
- Secretの自動失効や外部Vault連携

## 受け入れ条件

- [x] 未検査、検出あり、検査失敗のデータをServerへ送らない
- [x] AI Workerは継続できるが、必須Artifact待ちの工程は完了しない
- [x] 同じ送信データの検査、伏字、送信を順番に処理する

## 検証

- [x] 既知形式Secretの検出Test（full PEM回帰を含む）
- [x] Scanner異常、Queue上限、再送のIntegration Test（手動／自動入口と同一Artifact直列化を含む）
- [x] 伏字後PreviewのUI Test

## 実装メモ

実行枠とQueueはAWOP-05-05を再利用し、検査器を汎用Plugin基盤にしない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-09-C0](./AWOP-09-09-C0-secret-scan-quarantine.md) | 4 | AWOP-05-05、AWOP-09-08 | DONE |
| [AWOP-09-09-C1](./AWOP-09-09-C1-redaction-preview-rescan.md) | 4 | C0 | DONE |
| [AWOP-09-09-C2](./AWOP-09-09-C2-scan-queue-send-retry.md) | 4 | C0、C1、AWOP-05-05 | DONE |
| [AWOP-09-09-R1](./AWOP-09-09-R1-pr94-pem-redaction.md) | 2 | C1、PR #94レビュー指摘 | DONE |
| [AWOP-09-09-R2](./AWOP-09-09-R2-pr94-scanner-composition.md) | 5 | C0、C2、AWOP-09-08-C1、PR #94レビュー指摘 | DONE |
| [AWOP-09-09-R3](./AWOP-09-09-R3-pr94-artifact-serialization.md) | 3 | C2、PR #94レビュー指摘 | DONE |
| [AWOP-09-09-R4](./AWOP-09-09-R4-pr94-automatic-artifact-snapshot.md) | 3 | R1、R2、R3、PR #94再レビュー指摘 | DONE |
| [AWOP-09-09-R5](./AWOP-09-09-R5-pr94-ci-build-typecheck.md) | 0.5 | C0、C1、C2、R1、R2、R3、R4、現行`origin/main`、PR #94 Build失敗 | DONE |

2026-09-07〜08、AWOP-09-09-C0は依存と開始Gateを確認し、専用Group Branch `coordination/awop-09-09-c0`から受入した。Unit 6件、Integration 3件、Runner typecheck／build、対象Lint、差分検査を確認した。C1はC0受入済み、Write Scopeと専用Group Branch `coordination/awop-09-09-c1`を確認して受入し、伏字Preview／再検査のUnit 4件、Integration 2件、Runner typecheck／build、対象Lint、差分検査を確認した。C2はC0／C1／AWOP-05-05の依存とWrite Scopeを確認して専用Group Branch `coordination/awop-09-09`へ集約し、Unit 7件、Integration 4件、C0／C1依存15件、Runner／Spikes typecheck、対象ESLint、差分検査を確認した。3子Ticketの実差分と親Acceptance Criteriaを突合し、親Ticketを`DONE`へ更新した。

PR #94レビューで、PEM Private Keyの伏字が本文を残す不備、既存の手動Preview／自動Artifact送信へのScanner未接続、同一Artifactの送信直列化不足を確認した。R1〜R3を追補し、全追補と変更後PR CIの確認まで親Ticketを`IN_PROGRESS`に保つ。

R1〜R4のReport、Summary、実差分、局所Validationを確認し、各子Ticketを`DONE`へ受入した。R1はPEM blockのFail-Closed伏字、R2は手動／自動送信入口のScanner Composition、R3は同一Artifactの直列化、R4は自動Artifactのimmutable snapshotを実装済みである。current main統合後Buildでsnapshot Unit Fixtureの型エラーが検出されたためR5を起票し、変更後HeadのPR #94 CIと親Acceptanceの最終確認まで親Ticketは`IN_PROGRESS`を維持する。

合計12人日。C0→C1→C2の順で進め、AWOP-05-05の軽量Queueを再利用する。

## PR #94 R5受入追補（2026-09-08）

R5のcurrent main統合、automatic artifact snapshot Fixtureの型修正、局所Validation、変更後PR #94のBuild／Lint／Typecheck／Unit Test全成功を確認し、R5を`DONE`へ受入した。親AWOP-09-09は未完了の親Acceptance Criteriaがあるため`IN_PROGRESS`を維持する。

## Coordinator受入記録（2026-09-08）

- C0／C1／C2のReport、Summary、実差分、依存関係を突合し、各子Ticketが本親の責務境界とWrite Scopeを満たすことを確認した。
- C0の既知形式Secret検出・隔離、C1の伏字Preview／再検査、C2のQueue直列化・fail-closed再試行・必須Artifact完了条件を対象Unit／Integration Evidenceで確認した。
- 親Acceptance Criteriaと検証項目が成立したため、親Ticketを`DONE`へ受け入れた。Repository全体回帰はIntegration Gate／PR CIへ委譲する。

## Coordinator最終受入記録（2026-09-09）

C0／C1／C2およびR1〜R5の実差分、Acceptance Criteria、局所Validationを再突合した。C0の既知形式Secret検出・隔離、C1の伏字Preview・再検査・UI経路、C2のQueue異常・再送、R1〜R4のレビュー修正、R5のcurrent main統合後Fixture修正を確認し、変更後PR #94のBuild／Lint／Typecheck／Unit Test全成功も確認した。

親の対象、受け入れ条件、検証項目をすべて確認でき、未解決Blockerもないため、親Ticketを`DONE`へ最終受け入れする。
