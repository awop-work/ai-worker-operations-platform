# review-binding-maps-by-caller-dec02 実行Summary

- Task: review-binding-maps-by-caller-dec02
- Worker: slot-2
- Attempt: 086f3acc-b60b-4eb6-a428-08ded12f4023
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T13:25:28.295Z

## 実行結果

固定コミットの原典を比較した。通常のBinding読取りと初期解析進捗は概ね対応するが、認可者がRunner所有者と異なる不正行、および一時停止中の進捗送信に差がある。表示側では不正な進捗Reportの世代によって失敗と非表示の差も生じる。テストは実行しておらず、不正行の到達可能性と全表示経路は未確認のため部分結果とする。

## 変更Path

- なし

## 検証

- git show/git grep 26d9455 と 81a55d6 の対象src・crates: 固定版のソースを静的に確認。テスト実行なし。
- 81a55d6:crates/awop-control-plane/tests/browser_auth_http.rs:3503-3574: テスト原典はBinding作成後のGET一致を検査する。今回の実行結果ではない。
- 81a55d6:crates/awop-control-plane/tests/browser_auth_http.rs:5424-5497: テスト原典は正常進捗204、replay、退行409を検査する。今回の実行結果ではない。一時停止中の進捗POSTや指摘した不正行の検証はこの範囲では確認できない。

## Findings

- 報告（未検証）: 観測・通常読取り: 旧26d9455のsrc/control-server/persistence/repository-runner-binding.ts:608-616は関連行が揃えば検証済みRecordを返し、欠落または指定owner不一致ならnull。PAUSEDもrunnerStatusとして返す。Rust 81a55d6のcrates/awop-control-plane/src/browser_runner_bindings.rs:116-160,164-183,262-271は対応する公開GETでBindingを返し、欠落・別ownerは404。公開値は旧内部Recordの全VersionやcreatedAtを含まない。
- 報告（未検証）: 観測・不正な認可者: 旧のsrc/control-server/persistence/repository-runner-binding-mapping.ts:219-226はauthorizedByUserIdとownerUserIdの一致を要求し、不一致は内部invariant、公開Binding GETでは503になる（src/app/api/projects/[projectId]/repository-runner-bindings/route-implementation.ts:139-145）。Rustのbrowser_runner_bindings.rs:132-160は両者をそれぞれ識別子として検証するが一致を要求せず、その行を200で返しうる。旧の初期解析進捗でも同じ不正行はscope認可のcatchで拒否され409となる一方、Rustのrunner_initial_analysis_progress.rs:98-118はBinding IDとALLOWEDを結合条件にするだけで認可者を検査しない。DB制約による当該行の到達可能性は未確認。
- 報告（未検証）: 観測・一時停止: 他の条件が揃う場合、旧のproject-scope-runner.ts:470-495,519-535はPAUSEDを拒否せず、initial-analysis-progress.ts:61-70,123-139は進捗を保存できる。旧route.ts:24-36は成功204。Rustのrunner_session.rs:274-290とrunner_initial_analysis_progress.rs:142-151,199-205はPAUSEDまたはOFFLINEをavailable=falseとして409にする。これは送信時の差であり、既存表示のstateがPAUSEDになるという意味ではない。
- 報告（未検証）: 観測・初期解析表示: 旧のproject-map-read-model-repository.ts:49-85,104-116とproject-dashboard-read-model-map-mapping.ts:278-309、およびRustのmap_repository_view.rs:66-120,147-160,178-197は、該当Bindingと許可済み関連行があれば、ReportなしをQUEUED、通常ReportをRUNNING、PUBLISHING/FAILEDを各状態として表示し、期限切れはEXPIRED、DraftはDRAFT_REVIEWとする。両者ともこの表示選択ではRunnerのPAUSEDを参照しない。
- 報告（未検証）: 観測・不正Reportの表示差: 旧は選択したReportを先にparseし、不正なら読取り失敗する（project-dashboard-read-model-map-mapping.ts:282-290）。Rustはmap_repository_view.rs:147-160でrestoreGenerationが現世代の文字列表現と一致しないReportをSQLで除外するため、欠落・異なる世代の不正Reportはparse失敗ではなく候補外となり、別候補またはprogress:nullになりうる。同世代でparse不能なら同ファイル:78-90でUnavailable。
- 報告（未検証）: 提案: 認可者不一致、一時停止中の進捗送信、不正Reportの世代欠落をそれぞれ同一DB条件の比較テストで確認し、要求仕様に照らして差を判断する。

## Follow-up

- DB制約と対象要件を確認し、認可者不一致行を作成できるか、PAUSED中の送信を受理すべきかを判定する。
- 実DBを用いた比較試験と、表示APIの公開エラーへの変換を確認する。
