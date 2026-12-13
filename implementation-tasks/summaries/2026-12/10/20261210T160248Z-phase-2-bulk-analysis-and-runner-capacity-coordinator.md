# 複数リポジトリの一括解析とRunner内のWorker数

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-10T16:02:48Z

## 実行結果

同じProjectの複数リポジトリを一度に再解析する案を検討稿に記載した。利用者が対象を選び、Runnerが待ち件数と端末の余力から並列数を決める。所有者の上限設定は任意とする案で、採否は未決。

## 変更Path

- `requirements-phase-2-draft.md`

## 検証

第1リリースの要件とRunner・Control Planeの実装を照合した。検討稿の変更段落と参照先の見出しを確認し、`git diff --check` を実行した。実行時間と端末負荷は未測定。

## Findings

- `awop-runner` の `9e82198` では、`execution/slots.rs` が重いExecutionの上限を1件に定め、`runtime/initial_analysis.rs` は初期解析の処理後に次の予約を取得する。
- `awop-control-plane` の `82266be` では、`baseline_map_publish.rs` が下書き作成時のProject版と対象リポジトリの基準を照合する。同じ版からWebとAPIの下書きを作成した場合、片方を確定した後、もう片方の下書きは以前の版を前提にしている。

## Follow-up

自動調整するWorkerの対象範囲を要件ヒアリングで確認する。一括解析を採用する場合は、一部の解析だけが失敗した場合と、別リポジトリの確定で版が進んだ場合の扱いを受入条件にする。
