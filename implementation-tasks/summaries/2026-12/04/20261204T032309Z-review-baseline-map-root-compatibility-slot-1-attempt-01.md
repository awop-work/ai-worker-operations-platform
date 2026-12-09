# review-baseline-map-root-compatibility 実行Summary

- Task: review-baseline-map-root-compatibility
- Worker: slot-1
- Attempt: 35762735-16ff-45e4-877e-7e5f28839584
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-04T03:23:09.678Z

## 実行結果

現行Rustでは、選択RepositoryにMapVersionが存在してMapRootがない場合、baseline analysis GETは503になる。固定されたTypeScript実装のsetup readerは同じroot欠落を許容してinitialAnalysisをnullにするため、旧HTTP層が正常なsetupを200で返すという前提では200対503の差が残る。ただし旧HTTPルートとレスポンス変換は指定読取範囲内で確認できず、差をHTTPレベルでは確定できなかった。

## 変更Path

- なし

## 検証

- 指定範囲の現行Rustソース、固定commit 26d9455のTypeScriptソース、およびMap要件・Ticketを読み取り照合: 完了。DB、サービス、テストは実行していない。

## Findings

- 報告（未検証）: 確認済み: 現行公開routeはGET /api/projects/{projectId}/baseline-analysis。crates/awop-control-plane/src/browser_baseline_analysis.rsのreadは認証後、REPEATABLE READ transaction内でauthorizeとsetupを呼ぶ。authorizeは有効なPROJECT_SETTINGS_MANAGE権限とPROJECT_ADMIN roleを要求する。
- 報告（未検証）: 確認済み: Rustのsetupは選択されたactive RepositoryのIDをmap_read::read_versionsに渡す。crates/awop-control-plane/src/map_read.rsのread_versionsはMapRootがなく、選択RepositoryにREPOSITORY_CODE_GRAPHまたはIMPACTの行が1件以上あれば、状態やrestore generationの判定前にUnavailableを返す。Failure変換により503 BASELINE_ANALYSIS_UNAVAILABLEとなる。MapRootも対象行もなければ処理は継続し、initialAnalysisはnullとなる。
- 報告（未検証）: 確認済み: 26d9455のsrc/control-server/persistence/project-dashboard-read-model-reader.tsのcreateProjectAnalysisSetupReaderはactive membership、PROJECT_ADMIN、現在のrestore generationを確認し、PROJECT_SETTINGS_MANAGEの設定を読み取る。権限が無効でもreader自体は拒否せず、開始可否のprojectionに渡す。MapVersion検索はProject、REPOSITORY_CODE_GRAPH、入力restore generationに限定される。
- 報告（未検証）: 確認済み: 同commitのsrc/control-server/persistence/project-dashboard-read-model-map-mapping.tsのprojectMapProjectionはMapRootがnullならMapVersionを検査する前にmap:nullを返す。createProjectAnalysisSetupReaderはrepositories、selectedRepositoryId、selectedRunnerIdとinitialAnalysis:nullを返す。旧HTTP routeの正確な定義と、この結果のHTTP statusへの変換は指定されたsrc/control-serverの範囲では確認できなかった。
- 報告（未検証）: 契約上の判断: requirements/08-maps.md §13.6は新規Project作成時の空のBaseline Map Version 0を要求し、§13.11はMap Versionの番号、状態、Repositoryごとの基準Commit、作成元、日時を定める。implementation-tasks/08-maps/tickets/AWOP-08-01-C0-map-schema-contract.mdはProject単位のMapRootとRepositoryなしのVersion 0、後続のRepository-bound MapVersionに必要なRepository、Base Commit SHA、Source Digestを区別する。したがってroot欠落を新規Projectの正常な目標状態と断定する根拠はなく、旧readerが許容したことだけで移行後の永続状態として契約上有効とも断定できない。旧データの到達可能性や移行保証は未確認。
- 報告（未検証）: 既存fixture: crates/awop-control-plane/tests/browser_auth_http.rsのcheck_published_mapはrootなしのmaps GETと、root version 2およびCURRENTとSUPERSEDEDのRepository-bound MapVersionを別々に用意するが、rootなし・CURRENT Versionありのbaseline-analysis GETを確認していない。
- 報告（未検証）: 提案する受入証拠: 専用Test DBで有効なProject Admin session、active membership、対象Repository、現在generationのCURRENT REPOSITORY_CODE_GRAPH Versionを作り、MapRootが存在しないことをSQLで確認したうえで公開GETのstatusとinitialAnalysis:nullを検証する。rootもVersionもない場合、rootとVersionが整合する場合、別Repositoryまたは旧generationの行、権限無効・非Admin・失効sessionを併せて検証し、GETがMapRootやVersionを作成・変更しないことを確認する。実DBの制約がこのfixtureを許すか、移行上この状態が存在し得るかは未実行の仮説であり、受入前に確認が必要。

## Follow-up

- 旧HTTP routeと認証・権限無効時のstatusを確定するため、26d9455のHTTPルーティングおよびhandlerが置かれた範囲の読取許可が必要。
- 旧データの契約上の移行可能性とfixtureの成立を確定するため、関連するschema・migration・移行要件の読取範囲が必要。
