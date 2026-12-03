# AWOP-09-09-R3: PR #94 同一Artifact送信の直列化

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/05-local-runner.md` 8.3、`requirements/09-interface-and-artifacts.md` 16.3
- 対応AC：AC-10、AC-21
- 親チケット：AWOP-09-09
- 依存：AWOP-09-09-C2、PR #94レビュー指摘

## 目的

同一Artifact／candidate identityの検査・伏字／再検査・送信完了を一つのserial ownershipで保護し、異なるArtifactだけを設定されたScanner Queue concurrencyまで並行処理する。

## Write Scope

- `src/local-runner/artifact-secret-send-retry.ts`：Artifact／candidate identityごとの最小Mutex／Fenceとcompletion状態の更新を追加する
- `tests/unit/awop-09-09-secret-scanner-retry.test.ts`
- `tests/integration/awop-09-09-secret-scanner-retry.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-09-R3/` のうち担当Workerが本Ticket用に新規作成するSummaryだけ

C0 Scanner Queue、C1 Redaction、Preview Share、Transport Session、Ticket状態、共有設定、Schema／Migrationは変更しない。Queue全体のConcurrencyを1へ固定して同一Artifactの競合を隠す実装は禁止する。

## Coordinator開始ゲート

- C2のScanner Queue契約を確認済みで、R2とはWrite Scopeが重ならないため`READY`で開始する。R2のCompositionを迂回せず、同じC2送信境界へ適用する。
- 要件8.3の初期Concurrency 2（設定1〜4）を維持し、異なるArtifactの並列性を失わせない。

## 対象

- [x] 同一`artifactId`を同時投入してもscan→redaction/rescan→sendが重ならない
- [x] 同一IDで重複sendを発生させず、片方の失敗がもう片方の成功済みcompletion stateを巻き戻さない
- [x] 異なるArtifactはdefault concurrency=2で並行可能である
- [x] candidate identityが同じArtifactに紐づく再送も同じserial ownershipへ入る

## 対象外

- Scanner検出ロジック、PEM伏字、Preview／自動送信Composition
- Queue実装そのもののConcurrency変更
- Repository全体のFull Check

## 受け入れ条件

- [x] default concurrency=2で同一Artifactの同時2 workflowが非重複かつ一貫したcompletion stateになる
- [x] send callbackは同一Artifactにつき最大1回の成功送信だけを観測する
- [x] 異なるArtifactの同時処理は設定Concurrencyを上限に継続する

## 検証

- [x] 同一Artifact同時投入のUnit／Integration Regression（scan／send overlap検出）
- [x] 送信失敗＋並行成功時のcompletion rollback否定系
- [x] 異なるArtifactの並列性確認、対象Typecheck／Lint、`git diff --check`

## 実装メモ

Identity mapのentryはworkflow終了後に解放し、失敗時の状態を別workflowが無条件に`delete`しない。Scanner Queueのglobal slotを占有し続ける待機や、同一Artifactだけでなく全Artifactを直列化する実装は避ける。
