# audit-map-model-three-functions-dec03 実行Summary

- Task: audit-map-model-three-functions-dec03
- Worker: slot-1
- Attempt: af45368d-b2f4-4209-b979-f44ae1949f01
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T15:39:17.435Z

## 実行結果

固定版の指定ファイルを静的に照合した。旧版の全体 Map は明示的なトランザクションを使わず、Repository 別は Repeatable Read、Rust は両方を Repeatable Read で読む。旧版の Repository 選択・解析状態の呼出先と GET 入口は指定 read_scope 外のため、旧版の DB 呼出と例外の完全な行対応、および GET 差の独立確認は未完了。

## 変更Path

- なし

## 検証

- git show 26d9455:src/control-server/persistence/project-map-read-model-reader.ts; git show 81a55d6 の指定 Rust 3 ファイル: 固定コミットのソースを読み取り専用で静的確認。Git は一時キャッシュ作成不可の警告を出したが、対象ソースの取得は成功した。
- 既存の map-analysis-reads.md、map-tree-read-conditions.tsv、map-version-domain.tsv の確認: 既存結果を参照。テスト、DB 接続、書込み、既存条件の再実行は行っていない。

## Findings

- 報告（未検証）: 観測：旧 reader の直接呼出順は、Repository 別のみ readRepositorySelection → 現行 restoreGeneration.findFirst → mapRoot.findUnique と mapVersion.findMany を Promise.all → CURRENT の repository.findMany、mapVersionNode.findMany、mapEdge.findMany、CONFIRMED evidence.findMany を条件付き Promise.all → versionNode が参照する mapNode.findMany → mapping → Repository 別のみ readRepositoryAnalysisState。version は project と MAP_KINDS に限定し、Repository 別は選択 ID、選択なしは空文字で絞る。evidence は CURRENT と、同じ repository・kind・commit・digest・現行世代を持つ SUPERSEDED を対象にする。直接呼出は [project-map-read-model-reader.ts]([local path omitted] の固定版 26d9455、119–220 行。
- 報告（未検証）: 観測：旧版は Repository 別だけ $transaction の RepeatableRead に入り、選択不能なら restoreGeneration の読取前に REPOSITORY_UNAVAILABLE を返す。全体表示はこの関数内で明示的なトランザクションを開始しない。世代行がない、不正、負値、または要求世代と不一致なら invariant error。入力 context や抽出 ID の不正も同じ invariant error となる。DB 例外はこの reader 内では捕捉されない。同ファイル固定版 71–94、101–135 行。
- 報告（未検証）: 観測：Rust の GET は project ID 検証、認証後に transaction を開始して Repeatable Read を設定し、transaction 内で ProjectView 認可、query 解析、Repository 別なら選択、root と versions、projection、必要なら Repository projection、commit の順。認証自体は transaction の前に行い、Map の世代には actor.restore_generation を渡す。reader 内で現行世代を再取得して要求世代と比較する旧版とは境界が異なる。[browser_maps.rs]([local path omitted] の固定版 81a55d6、64–112 行。
- 報告（未検証）: 観測：Rust の選択は ACTIVE repositories を normalized_identifier、repository_id 順に読み、指定 ID が存在しなければ Denied、指定なしは先頭または空選択。続いて root を単独取得し検証してから、指定 project・2 種類の map_kind・必要な repository に限定した versions を repository_id、version_number 順に取得する。旧版の root と versions は並行して開始する。[map_repository_view.rs]([local path omitted] の固定版。
- 報告（未検証）: 観測：Rust は CURRENT version ごとに順次、ACTIVE かつ commit 一致の repository EXISTS → version_nodes と nodes の INNER JOIN → 同一 snapshot の CURRENT／SUPERSEDED に属する CONFIRMED evidence → edges を読む。旧版の repository・versionNodes・edges・evidence の一括並行取得と、その後の nodes 取得とは呼出単位と順序が異なる。Rust は root・version・世代の整合、親・merge 関係、evidence provenance、edge などを検証し、不正なら Unavailable。INNER JOIN で対応 node が欠けた行が落ちる場合の旧 mapping との受否差は、旧 mapping が read_scope 外なので判定できない。[map_read.rs]([local path omitted] の固定版 141–168、226–280、341–425、477–545 行。
- 報告（未検証）: 観測：Rust の Repository projection は選択 repository・root・commit のいずれかがなければ追加 SQL なしで返る。揃う場合は条件に合う INITIAL analysis_bindings と ALLOWED runner binding の存在を照会し、CLAIMED binding に対応する最新 draft を取得し、statement_timestamp を取得する。進捗 report の世代が異なる binding は SQL で除外される。[map_repository_view.rs]([local path omitted] の固定版 124–199 行。
- 報告（未検証）: 観測：Rust の SQL エラーと読取整合性違反は Unavailable、入力不正は Invalid、認可または指定 Repository 不在は Denied。GET はそれぞれ 503 PROJECT_MAP_UNAVAILABLE、400 PROJECT_MAP_REQUEST_INVALID、403 PROJECT_MAP_ACCESS_DENIED を no-store で返す。[map_read.rs]([local path omitted] の固定版。
- 報告（未検証）: 既存試験の事実：[map-analysis-reads.md]([local path omitted] は Map GET 178 条件中 147 一致・31 差を報告し、異なる世代の進捗を持つ保存済み草案の表示差、特殊な ID の同時刻順序差、長い Repository ID の 400／403／503 差を記録する。旧 GET は認証・認可済み管理者をハンドラに渡したため、認証からの完全な両版比較ではない。実際の復元や本番発生件数も未検証。map-tree-read-conditions.tsv は主に Git tree／Runner の条件、map-version-domain.tsv は宣言値と旧関数の単体照合であり、通常 Map GET の全 DB 行・競合・例外の網羅を示さない。
- 報告（未検証）: 未解決：旧版 readRepositorySelection、readRepositoryAnalysisState、mapProjectMapRows、GET 入口の実装は指定 read_scope 外であり、内部の全 SQL、例外から HTTP への変換、旧 GET の唯一の製品入口であることを独立に検証できない。旧版の全体 Map の並行更新時の実際の応答差、および Rust の JOIN による欠落行の扱いは静的観測だけでは確定しない。

## Follow-up

- 完全な旧版行対応を行うには、固定版 26d9455 の project-map-read-model-repository.ts、project-map-read-model-mapping.ts、Map GET の route 実装、および必要な直接依存を read_scope に追加する。
