# review-plan-mapping-product-reads-dec03d 実行Summary

- Task: review-plan-mapping-product-reads-dec03d
- Worker: slot-3
- Attempt: ac7ca7ca-0099-4d57-9189-db633823e951
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T17:26:08.778Z

## 実行結果

固定版の保存行マッピング、再送時の依存関係照合、Rustの正常配送入口と既存の公開表示比較を対応づけた。保存済みグラフへの別承認や曖昧な候補の比較入力は未検証のため、照合完了とは判定しない。

## 変更Path

- なし

## 検証

- git show 26d9455 / 81a55d6 の指定ファイルと parity 資料の読取り: 読取り完了。Git は一時キャッシュを作成できない警告を出したが、対象ファイルは取得できた。テストや実装は実行していない。

## Findings

- 報告（未検証）: 【観測】旧 task-plan-repository-mapping.ts:98-140 の Plan 読取りは、ID、Request、承認済み Contract Version、revision、status、scope、version、作成者・日時と Task を選ぶ。Task は title、overview、kind、表示状態、内部段階、scope、waitingInfo、doneConditions、requiredArtifacts、担当者・日時と Repository の branch・commit・scope・digest を含む。Task ID と Repository ID で順序付け、project・plan の所属を検査する。
- 報告（未検証）: 【観測】通常の TASK_SELECT は依存辺を取得せず、Plan・Task の goal、constraints、nonGoals も独立した保存列として選ばない。Task の goal は overview として比較される。依存辺は再送照合時に task-plan-repository-storage.ts:415-456,825-926 で別に読み、FINISH_TO_START と件数・参照先を確認する。
- 報告（未検証）: 【観測】旧 request-plan-control.ts:1862-1924 は既存 Plan の属性を planMatchesProposal で照合し、その後 matchesDependencyGraph を呼ぶ。書込み競合後にも再読するが、Workflow source がある場合は一致しても元の例外を再送出する。既存資料 docs/migrations/rust/2026-11-30-parity/operation-display-and-cli-reports.md:25-31 はこの分岐の試験範囲と、旧配送サービスの保存例外32条件を記録する。
- 報告（未検証）: 【観測】旧 storage.ts:853-908 は title・overview・kind・scope と明示 ID から候補を作り、依存先の対応が確定した後には依存辺で候補を選び直す。一方、依存先が未解決でも候補が一つなら先に確定し、最後の辺検査で不一致なら失敗する。最終検査後のバックトラックはない。候補集合は最初に構築され、各反復では使用済み ID と解決済み依存で絞るため、以前の候補を新たな DB 読取りで更新する処理ではない。
- 報告（未検証）: 【観測】旧 repository の readLatestForRequest は status で絞らず revision 降順、ID 昇順の先頭を選ぶ（task-plan-repository-storage.ts:369-379）。request-plan-control.ts:1992 と :2490 はこの最新行を読む。これだけで古い状態の候補が製品上受理されるとは結論できない。
- 報告（未検証）: 【観測】Rust request_initial_plan_store.rs:79-175 の reuse_graph は READY Plan の scope、同一 Group、Task 件数を確認し、提案順から導いた ID を含む Task ID 自体で title・overview・kind・作成者・未割当・scope を照合する。依存辺を再取得し、Queue の復元世代と影響も確認する。旧の候補による ID 対応とは異なるが、このコード差だけでは公開動作の差を確定できない。通常配送の呼出しは資料上 runner_conversation_delivery.rs:329-338 に接続される。
- 報告（未検証）: 【観測】計画表示は docs/migrations/rust/2026-11-30-parity/task-plan-review.md:31-47 に、旧 readTaskPlan と Rust request_plan_read.rs の公開 GET 34条件で応答全体一致と記録される。別の Dashboard は browser_dashboard.rs:466-495 で Task と表示名を読み、依存辺を別取得する。初回計画の表示名は旧が保存し Rust が保存せず、両版の一覧・詳細で Group ID にフォールバックする実測差が initial-plan-task-group-display.md に記録される。古い表示名の版・時刻は両版とも対象画面を503にする。
- 報告（未検証）: 【観測】initial-plan-graph-and-title.md は依存関係15計画で受理・保存結果が一致し、同一結果の再送6条件が両版で重複扱いだったと報告する。一方、保存済みグラフへの別承認でタイトル差が影響するかは同資料自体が未確認としている。初回保存で U+0085 や明示タイトル中のタブ・改行に受理差がある。
- 報告（未検証）: 【提案】次の照合は、同じ title・overview・kind・scope を持つ複数 Task、未解決依存を持つ一意候補、明示・自動 ID の混在、保存済みグラフへの別承認を入力として、旧実配送と Rust 公開配送の応答・保存行を比較する。既存の15計画や同一結果の再送6条件だけでは候補選択後の不一致や別承認を網羅したとは示せない。

## Follow-up

- 未確認入力と既存条件は docs/migrations/rust/2026-11-30-parity/initial-plan-graph-and-title.md および initial-plan-graph-inputs.tsv、initial-plan-conflict-replay.tsv で特定し、必要なら専用テストDBで公開入口の比較を行う。
- 旧 readLatestForRequest の各利用者による古い候補の最終判定は、指定読取範囲外の実呼出先を含むため、追加の読取範囲が必要。
