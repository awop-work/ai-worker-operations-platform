# AWOP-09-09-R1: PR #94 PEM Private Key伏字のFail-Closed修正

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/09-interface-and-artifacts.md` 16.3、`requirements/05-local-runner.md` 8.3
- 対応AC：AC-10、AC-21
- 親チケット：AWOP-09-09
- 依存：AWOP-09-09-C1、PR #94レビュー指摘

## 目的

PEM Private KeyをBEGINから対応するENDまで完全に伏字化し、終端欠落・形式不整合・複数行本文を安全に処理できない場合はPreview候補をFail-Closedで拒否する。

## Write Scope

- `src/local-runner/artifact-secret-redaction.ts`
- `tests/unit/awop-09-09-secret-redaction-preview.test.ts`
- `tests/integration/awop-09-09-secret-redaction-preview.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-09-R1/` のうち担当Workerが本Ticket用に新規作成するSummaryだけ

C0 Scanner、Preview Share、送信Transport、Queue、Ticket状態、共有設定、Schema／Migrationは変更しない。Raw Private Key bytes、BEGIN／END markerをPreview、Metadata、Error、Summaryへ出さない。

## Coordinator開始ゲート（2026-09-08）

- PR #94のHead `7104ad5`、専用Parent Branch `coordination/awop-09-09`、Integration target `main`を確認した。
- C1の伏字／再検査境界は受入済みだが、PEM patternのEND側optional matchがレビューで検出された。R1はC1のWrite Scopeを引き継ぎ、R2／R3と同一Sourceを変更しない。

## 対象

- [x] 対応するPEM Private KeyのBEGIN〜END全体を1候補として除去する
- [x] END欠落、種類不一致、複数ブロック不整合を`SOURCE_NOT_REDACTABLE`等でFail-Closedにする
- [x] 実際の複数行Private Key本文を使うRegressionを追加し、Preview body／content／metadataにkey bytesとterminatorが残らないことを確認する

## 対象外

- 新しいSecret形式、外部Secret Vault、Scanner Queueの変更
- 手動Preview／自動送信のComposition
- Repository全体のFull Check

## 受け入れ条件

- [x] 完全なPEM blockだけが安全な伏字候補になり、秘密本文とEND markerを一切露出しない
- [x] PEMを安全に完全除去できない入力は送信可能候補にならず、Preview生成を拒否する
- [x] 既存Bearer／Generic credentialの挙動とRaw Secret非開示を壊さない

## 検証

- [x] 対象Redaction Unit／Integration Test（複数行full PEM、欠落／不一致終端、body／metadata）
- [x] Runner typecheck、対象Lint
- [x] `git diff --check`

## 実装メモ

正規表現のoptional終端だけを変更して部分一致を許さない。形式名のBEGIN／END対応を保ち、置換文字列へ元入力を含めない。Repository全体回帰はPR CIへ委譲する。
