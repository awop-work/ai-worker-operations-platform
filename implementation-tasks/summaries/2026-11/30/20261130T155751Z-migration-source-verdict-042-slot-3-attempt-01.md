# migration-source-verdict-042 実行Summary

- Task: migration-source-verdict-042
- Worker: slot-3
- Attempt: f135e16a-ffee-4c64-ab83-1b0b8f26541f
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:57:51.056Z

## 実行結果

固定版26d9455と81a55d6のソースを照合した。15ファイルすべてについて確認範囲を記録したが、複数の分岐と失敗時の副作用は追跡しきれていないため、完全な移植判定は保留とする。ファイル変更と外部接続は行っていない。

## 変更Path

- なし

## 検証

- git cat-file -t 26d9455; git cat-file -t 81a55d6: 両方ともcommitとして存在することを確認。
- git show / git grep 26d9455および81a55d6: 指定された旧ファイルと対応候補、呼出元を固定版から静的に調査。製品・テストは実行していない。

## Findings

- 報告（未検証）: 1 | 旧試験・ライブラリ限定 | 旧:src/control-server/gate/human-gate-resubmission.ts:170 | 配布:crates/awop-control-plane/src/human_gate_resubmit.rs:81、163 | 旧関数は承認者・返却要件・証拠を確認して再提出モデルを生成し、同ファイル217行は承認後の4種の再確認コマンドを生成する。旧版の両関数の呼出元として見つかったのはtestsのみ。Rustには実際の再提出処理があるが、この旧ライブラリ関数群の製品呼出は確認できない。
- 報告（未検証）: 2 | 保留 | 旧:src/control-server/persistence/dashboard-operation-read-serializer.ts:273、442 | 配布:crates/awop-control-plane/src/browser_dashboard_execution.rs:138、215 | 旧版はoperationとcancel cleanupの状態、アクション、試行数、Runnerの整合性を検証して直列化する。Rustは観測結果から同種の表示を組み立てるが、不正な旧データ各分岐の拒否条件と応答の差の照合が未了。旧serializerの各検証条件とRustの入力・出力の対照が必要。
- 報告（未検証）: 3 | 保留 | 旧:src/control-server/persistence/dashboard-operation-read.ts:753、787 | 配布:crates/awop-control-plane/src/browser_dashboard_execution.rs:42、138 | 旧版はRepeatable Readでtask、指定executionまたはoperation、commandと観測結果を読む。Rustのダッシュボードは最新executionとcommandを読むが、旧repositoryの指定ID読取が製品で必要な呼出経路か、失敗・古い観測の全分岐が等価か未確認。旧呼出元と配布API契約の確認が必要。
- 報告（未検証）: 4 | 保留 | 旧:src/control-server/persistence/human-gate-decision-repository.ts:1092、1126、1252、1277、1313、1369 | 配布:crates/awop-control-plane/src/human_gate_write.rs:65、92、102、crates/awop-control-plane/src/human_gate_decision.rs:95 | 旧版は認可とmembership・permission再確認、generation fence、version更新、decision・auditをtransaction内で行う。Rustも判断・version・監査を書き、通常HTTPルートに接続されている。全選択肢、認可失効競合、監査失敗時の旧挙動との等価性は未照合。
- 報告（未検証）: 5 | 保留 | 旧:src/control-server/persistence/human-gate-read-repository.ts:293、330 | 配布:crates/awop-control-plane/src/browser_gates.rs:465、487、530 | 旧版はProject内の可視Gate一覧とID指定読取を提供し、不正な永続データを拒否する。Rustは通常HTTPルートに可視一覧を接続する。旧ID指定repository読取が別の製品経路から使われるか、可視条件と異常データ時の全分岐を確認する必要がある。
- 報告（未検証）: 6 | 保留 | 旧:src/control-server/persistence/human-gate-resubmission-repository.ts:510、536、548、604、618、640 | 配布:crates/awop-control-plane/src/human_gate_resubmit.rs:81、163、193、225、crates/awop-control-plane/src/human_gate_write.rs:65、92 | 両版に必要証拠、承認者、version、reason・decision・auditの書込がある。旧版はgenerationをtransaction内で確認する。Rust再提出関数自体には同じ確認が見当たらず、認証・認可側のtransaction境界を通じた失効競合の扱いを確認する必要がある。
- 報告（未検証）: 7 | 保留 | 旧:src/control-server/persistence/project-dashboard-read-model-integration-mapping.ts:67、173、399、548 | 配布:crates/awop-control-plane/src/browser_dashboard.rs:348、358、372、crates/awop-control-plane/src/browser_dashboard_details.rs:93、281、crates/awop-control-plane/src/browser_dashboard_integration.rs:20 | 旧版はartifact、evidence、integration confirmation、validationを投影する。Rust側にもそれぞれの読取と組立があるが、古い証拠、参照不整合、失敗時の全分岐と各フィールドの対応は未照合。
- 報告（未検証）: 8 | 保留 | 旧:src/control-server/persistence/project-dashboard-read-model-map-mapping.ts:277、355 | 配布:crates/awop-control-plane/src/browser_dashboard_maps.rs:13、46、117、151 | 旧版は初期解析進捗とProject Mapを投影する。Rustはrepository選択、generation付きbaseline、draft、Runner可用性と開始不可理由を投影し、ダッシュボードから呼ばれる。複数repositoryや旧データの各選択条件の等価性は未確認。
- 報告（未検証）: 9 | 保留 | 旧:src/control-server/persistence/project-dashboard-read-model-mapping.ts:230、327、427、456、592、774 | 配布:crates/awop-control-plane/src/browser_dashboard.rs:174、219、466、crates/awop-control-plane/src/browser_dashboard_conflict.rs:18 | 旧版はtask group、task、queue、conflict、gate等を検証・投影し、旧groupにdisplay bindingがない場合はIDを名前として使う。Rustにもgroup IDへのfallbackと関連投影がある。各状態・旧データ・異常時の完全な比較には残りのmapping関数の対照が必要。
- 報告（未検証）: 10 | 保留 | 旧:src/control-server/persistence/project-dashboard-read-model-reader.ts:169、211、221、908 | 配布:crates/awop-control-plane/src/browser_dashboard.rs:291、334、372 | 旧readerはProject単位で複数repositoryを組み合わせ、task group、cancel cleanup、map等を読む。Rustのreadも認可後に各投影を集約する。旧analysis setup readerを含む全読取と、欠損delegate・不正データ時の挙動は未照合。
- 報告（未検証）: 11 | 保留 | 旧:src/control-server/persistence/project-dashboard-read-model-selects.ts:57、126、156、175、196、233 | 配布:crates/awop-control-plane/src/browser_dashboard.rs:466、crates/awop-control-plane/src/browser_dashboard_execution.rs:104、crates/awop-control-plane/src/browser_dashboard_details.rs:93 | 旧版はtask、execution、gate、artifact、evidence、map等の取得列と許容状態を定義する。Rustでは複数SQLに取得列が分散する。各列と許容状態の全件照合、および旧データの不正値に対する拒否条件の証拠が必要。
- 報告（未検証）: 12 | 保留 | 旧:src/control-server/persistence/project-dashboard-read-model.ts:29、35、47 | 配布:crates/awop-control-plane/src/browser_dashboard.rs:77、83、91、291、crates/awop-control-plane/src/http.rs:168 | 旧境界はProject contextとIDを検証し、dashboardまたは指定taskをprojection readerから返す。Rustは通常HTTPルートに両読取を接続し、認証・Project認可後に集約する。null・not-foundや失敗時の応答を含む全分岐の等価性は未確認。
- 報告（未検証）: 13 | 旧試験・ライブラリ限定 | 旧:src/control-server/persistence/provider-permission/execution-policy-snapshot-repository.ts:554、585、617、639、651 | 配布:crates/awop-control-plane/src/project_deletion.rs:455、crates/awop-control-plane/src内のexecution_policy_snapshots探索 | 旧版はimmutable snapshotのcapture・read、異なる材料の衝突拒否、captureと停止時のauditを実装する。旧src全体でfactoryの製品呼出元は見つからず、Rust側では当該テーブル名は削除対象としてのみ見つかった。旧機能の通常起動への接続を確認できないため、単純な製品機能の欠落とは判定しない。
- 報告（未検証）: 14 | 保留 | 旧:src/control-server/persistence/provider-permission/execution-provider-audit-repository.ts:235、250、294、旧:src/control-server/runner-transport/task-transport.ts:3467 | 配布:crates/awop-control-plane/src/runner_task_provider_audit.rs:36、71、89、crates/awop-control-plane/src/runner_task_plain_result.rs:168 | 旧版はexecution単位でprovider auditを保存・再読し、異なる材料を拒否し、transportから構成される。Rustは結果受信時にprovider・adapterを検証し、同一内容を冪等扱いして保存する。旧read利用箇所、旧auditデータのpolicy材料、競合と失敗時の全分岐は未照合。
- 報告（未検証）: 15 | 保留 | 旧:src/control-server/persistence/task-comment-repository.ts:151、286、371、408 | 配布:crates/awop-control-plane/src/browser_comments.rs:82、145、182、199、209、crates/awop-control-plane/src/http.rs:167 | 両版は本文正規化、Project内taskの存在確認、一覧、task行ロック下のsequence採番と追記を実装する。Rustは通常HTTPルートに接続される。旧repositoryとRustの不正永続行、一覧のauthor結合、DB失敗時の全分岐の差は未確認。

## Follow-up

- 保留項目について、旧版の実呼出元から配布版のHTTP・Runner入口、DB読書き、エラー伝播まで追跡し、各分岐と旧データの挙動を比較する。
- 特に6のrestore generation失効競合と、14の既存audit読み出し・材料差異を固定版ソースで追加確認する。
