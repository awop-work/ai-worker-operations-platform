# AWOP-09-09-C1: 伏字Previewと再検査

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.3
- 対応AC：AC-10、AC-21
- 親チケット：AWOP-09-09
- 依存：AWOP-09-09-C0

## Write Scope

- `src/local-runner/artifact-secret-redaction.ts`：C0で隔離されたArtifactからRaw Secretを含まない伏字Preview候補を作り、編集後の新しい候補をC0 Scannerへ再検査する境界だけを所有する
- `tests/unit/awop-09-09-secret-redaction-preview.test.ts`
- `tests/integration/awop-09-09-secret-redaction-preview.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-09-C1/` のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存の`src/local-runner/artifact-secret-scanner.ts`、AWOP-05-05 Queue、AWOP-09-08 Artifact Repository／Preview Ingress、Secretの送信・再試行、Ticket状態、共有設定、Package、Schema／Migrationは変更しない。C1は送信Transportを所有せず、Raw SecretをPreview、Log、Error、Summaryへ出さない。

## Coordinator開始ゲート（2026-09-07）

- Group：`AWOP-09-09-C1`、Integration target：`main`、専用Group Branch：`coordination/awop-09-09-c1`、所有者：Coordinator、Base commit：`a851ff5`。
- AWOP-09-09-C0が`DONE`で、Secret検査・隔離・fail-closed送信境界を受入済みであることを確認した。C1はその契約を利用し、C2のQueue待機・送信再試行は実装しない。
- AWOP-02-07-D3、AWOP-09-06-C0、AWOP-09-09-C0とはWrite Scopeを共有しない。伏字Previewと再検査のLocal境界・専用Testに限定する。

## 目的

隔離された送信データを伏字化して利用者へPreviewし、編集後の内容を新しい送信候補として再検査できるようにする。

## 対象

- [x] 隔離データから伏字候補を作る
- [x] 伏字後Previewを表示できる形へする
- [x] 編集／伏字後のデータを再検査する
- [x] 元の未検査データを再送対象へ戻さない

## 対象外

- Secretの自動失効
- 汎用Scanner Plugin基盤

## 受け入れ条件

- [x] 伏字後データも再検査成功前にServerへ送らない
- [x] PreviewでRaw Secretを新たなLogへ記録しない
- [x] 元データと再検査済みデータを区別できる

## 検証

- [x] 伏字と再検査のUnit Test
- [x] Preview経路のUI Test

## Coordinator受入記録（2026-09-07）

- Worker-3 attempt-01のReport、Summary、実差分を突合し、変更がC1のWrite Scope内に限定されていることを確認した。
- `npm run typecheck:runner`、対象ESLint、専用Unit 4/4、専用Integration 2/2、`npm run build:spikes`、`git diff --check`を最終Snapshotで確認した。
- 要件16.3のRaw Secret非開示、再検査成功前の送信不可、元データと編集候補の分離を確認し、Ticketを`DONE`へ受け入れた。
