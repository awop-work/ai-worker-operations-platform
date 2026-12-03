# AWOP-09-09-C2: Secret検査Queueと再送Integration

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.3
- 対応AC：AC-10、AC-21
- 親チケット：AWOP-09-09
- 依存：AWOP-09-09-C0、AWOP-09-09-C1、AWOP-05-05

## Write Scope

- `src/local-runner/artifact-secret-scanner.ts`：既存のAWOP-05-05軽量Queueを使う送信直前Scanner境界に、検査成功後だけ送信し、Queue／Scanner／送信失敗をfail-closedで扱う順序制御と限定的な再試行を追加する
- `src/local-runner/artifact-secret-send-retry.ts`：必要な場合に限り、C0 ScannerとC1候補を接続するLocal送信再試行境界を追加する
- `tests/unit/awop-09-09-secret-scanner-retry.test.ts`
- `tests/integration/awop-09-09-secret-scanner-retry.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-09-C2/` のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存の`src/local-runner/execution-slots-queue.ts`、`src/local-runner/artifact-secret-redaction.ts`、`src/local-runner/artifact-preview-share.ts`、AWOP-09-08 Artifact Repository／Preview Ingress、Schema／Migration、共有設定、Ticket状態は変更しない。Repository全体Scan、新しい汎用Queue、未検査データの迂回送信は追加しない。

## Coordinator開始ゲート（2026-09-07）

- Group：`AWOP-09-09-C2`、Integration target：`main`、専用Group Branch：`coordination/awop-09-09-c2`、所有者：Coordinator、Base commit：`33dab1a`。
- AWOP-09-09-C0／C1とAWOP-05-05が`DONE`であること、C1の再検査境界を利用できることを確認した。C2は検査→（必要な伏字／再検査）→送信の順序制御と再試行だけを所有し、C1の伏字処理や05-05 Queue本体を変更しない。
- AWOP-02-07-D3およびAWOP-09-06-C0とはWrite Scopeを共有しない。

## 目的

AWOP-05-05の軽量Queueを再利用し、同じ送信データについて検査、伏字、再検査、送信を順序付きで処理する。

## 対象

- [x] Secret ScannerをAWOP-05-05の軽量Queueへ接続する
- [x] 同一送信データの検査と送信順序を直列化する
- [x] Queue上限とScanner異常時の再試行を扱う
- [x] 必須Artifact待ちの工程を送信成功まで完了させない

## 対象外

- 新しい汎用Queue基盤
- Repository全体Scan

## 受け入れ条件

- [x] 同じ送信データの検査、伏字、送信が順番に処理される
- [x] Queue上限超過で未検査データを迂回送信しない
- [x] 必須Artifactは検査済み送信成功まで完了扱いにならない

## 検証

- [x] Queue上限、Scanner異常、再送のIntegration Test

## Coordinator受入記録（2026-09-07）

- Worker-3 attempt-02のReport、Summary、実差分を突合し、変更がC2のWrite Scope内に限定されていることを確認した。
- C2 Unit 7/7、Integration 4/4、C0／C1依存15/15、Runner／Spikes typecheck、対象ESLint、`git diff --check`の成功を確認した。
- Queue内のscan→send順序、Queue／Scanner／send失敗のfail-closed再試行、C1再検査済みcandidateのみの送信、成功時のみ必須Artifactを完了扱いにする条件を確認し、Ticketを`DONE`へ受け入れた。Repository全体回帰はIntegration Gate／PR CIへ委譲する。
