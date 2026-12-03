# AWOP-09-09-R2: PR #94 Scanner Compositionと送信入口接続

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/09-interface-and-artifacts.md` 16.3、`requirements/05-local-runner.md` 8.3
- 対応AC：AC-10、AC-21
- 親チケット：AWOP-09-09
- 依存：AWOP-09-09-C0、AWOP-09-09-C2、AWOP-09-08-C1、PR #94レビュー指摘

## 目的

既存の手動Artifact Preview／confirm／share経路と自動Artifact送信の実入口を、C0／C2のSecret Scanner QueueへComposition Adapterで接続し、送信直前の同一body／metadataを検査してからTransportへ渡す。

## Write Scope

- `src/local-runner/artifact-preview-share.ts`：既存`ArtifactPreviewShareScanInput`をC0／C2 Scannerへ渡し、content／metadata digestに結び付いた結果をPreview Share境界へ戻すComposition接続だけを所有する
- `src/local-runner/artifact-secret-composition.ts`：手動／自動Artifact送信入口からScanner Queueと送信Transportを接続する新規の最小Adapter（必要な場合だけ作成）
- `src/local-runner/transport-session.ts`：既存の自動Artifact送信入口へAdapterを接続する場合の最小変更だけを許可する
- `src/local-runner/transport-session-contract.ts`：上記Adapter注入に必要な最小の型変更だけを許可する
- `tests/integration/awop-09-09-secret-scanner-composition.test.ts`
- `tests/unit/awop-09-09-secret-scanner-composition.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-09-R2/` のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`artifact-secret-redaction.ts`と`artifact-secret-send-retry.ts`は変更しない。Artifact Repository、Server API、Schema／Migration、Ticket状態、共有設定、未検査データの迂回送信は対象外とする。既存Portを変更する場合は同一Snapshotの全呼出し側とTestを更新し、後方互換のための旧経路を残さない。

## Coordinator開始ゲート

- C0／C2とAWOP-09-08-C1の契約を確認済みで、R1とはWrite Scopeが重ならないため`READY`で開始する。
- 既存手動PreviewのScanner Portは1引数のdigest-bound receiptを要求し、C0／C2 ScannerはRunner scope付き2引数であるため、Production Compositionでshape／scope／receiptを明示変換する。
- 自動Artifactは実際のRunner送信入口に接続し、単なるScanner直接呼出しのTestで代用しない。

## 対象

- [x] 手動Previewの`confirm`／`share`から、exact body＋metadataのScanner Queue、判定、digest-bound receipt、Transportまでを一つの実経路で通す
- [x] 自動Artifactの実送信入口も同じScanner Queueを通し、未検査・DETECTED・FAILED・Queue failureではTransportを呼ばない
- [x] 成功時だけC2の送信証明とPreview側のcontent／metadata digestを一致させ、body改変・metadata改変・receipt偽造を拒否する
- [x] 異なるArtifactは設定Concurrency内で並行可能なまま、同一Artifactの直列化はR3へ委譲する

## 対象外

- PEM pattern修正（R1）
- 同一ArtifactのMutex／Fence（R3）
- Artifact Repositoryの保存／削除、Server側再検査、Repository全体Scan

## 受け入れ条件

- [x] 手動Preview／confirm／shareと自動Artifact送信の両実入口がC0／C2 Scanner Queueを経由する
- [x] DETECTED、FAILED、Queue failure、receipt digest不一致ではTransport callが0回である
- [x] 成功TransportにはScanner成功済みのexact body／metadataだけが渡り、Raw SecretをUI／Log／Errorへ出さない

## 検証

- [x] 手動confirm／share→Scanner Queue→TransportのIntegration Test
- [x] 自動Artifact実送信入口→Scanner Queue→TransportのIntegration Test
- [x] DETECTED／FAILED／Queue failure／digest mismatchの否定系
- [x] 対象Typecheck／Lint、`git diff --check`

## 実装メモ

既存の`ArtifactPreviewShareScannerPort`とC0／C2の契約差をAdapter内に閉じ込める。送信直前にPreviewのbodyとmetadataを一度だけスナップショット化し、Scanner成功のreceiptをtransport inputへ反映する。実入口が複数ある場合は同じAdapterを再利用し、テスト専用の直結経路を追加しない。
