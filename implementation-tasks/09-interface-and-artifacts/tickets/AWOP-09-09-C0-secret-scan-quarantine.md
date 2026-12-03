# AWOP-09-09-C0: Artifact Secret検査と隔離

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.3
- 対応AC：AC-10、AC-21
- 親チケット：AWOP-09-09
- 依存：AWOP-05-05、AWOP-09-08

## Write Scope

- `src/local-runner/artifact-secret-scanner.ts`：送信直前の選択済みArtifactだけを検査し、既知形式Secretの検出、検査失敗のfail-closed判定、Runner内隔離を提供する。Repository全体は走査せず、AWOP-05-05の既存Queueへ接続する
- `tests/unit/awop-09-09-secret-scan-quarantine.test.ts`
- `tests/integration/awop-09-09-secret-scan-quarantine.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-09-C0/` のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存のAWOP-05-05 Queue、AWOP-09-08 Artifact Repository／Preview Ingress、Secretの伏字・再送UI、Ticket状態、共有設定、Package、Schema／Migrationは変更しない。

## Coordinator開始ゲート（2026-09-07）

- Group：`AWOP-09-09-C0`、Integration target：`main`、専用Group Branch：`coordination/awop-09-09-c0`、所有者：Coordinator、Base commit：`52bcad3`。
- AWOP-05-05とAWOP-09-08が`DONE`であることを確認した。C1／C2はC0受入後にのみREADY化する。
- AWOP-02-07-D3およびAWOP-09-06-C0とはWrite Scopeを共有しない。Secret Scannerの境界・隔離だけを実装し、Artifact Repository本体やProvider許可を変更しない。

## 目的

自動Artifactと手動添付を送信直前に検査し、未検査・Secret検出・検査失敗のデータをRunner内へ隔離する。

## 対象

- [ ] Artifact送信直前のSecret Scanner入力を定義する
- [ ] 既知形式Secretを検出する
- [ ] 未検査、検出あり、検査失敗をServer送信不可にする
- [ ] 検出／失敗データをRunner内へ隔離する

## 対象外

- Repository全体Scan
- Secret自動失効、外部Vault連携
- 伏字後Previewと再送

## 受け入れ条件

- [x] 未検査、検出あり、検査失敗のデータをServerへ送らない
- [x] Scanner失敗を検査成功として扱わない
- [x] AI Workerの実行継続と必須Artifact完了条件を分離できる

## 検証

- [x] 既知形式Secret検出Test
- [x] Scanner異常の否定Test

## Coordinator受入記録（2026-09-07）

- Worker-3 attempt-01のReport、Summary、実差分を突合し、変更がC0のWrite Scope内に限定されていることを確認した。
- 専用Unit 6件、Integration 3件、Runner typecheck／build、対象Lint、`git diff --check`の成功を確認した。
- 既知形式Secretの検出・隔離、未検査／検出／検査失敗のfail-closed送信境界、AI Worker継続と必須Artifact完了条件の分離を確認し、Ticketを`DONE`へ受け入れた。
