# migration-source-verdict-040 実行Summary

- Task: migration-source-verdict-040
- Worker: slot-1
- Attempt: cd6c70af-796b-4ac8-a5fc-7d4cb0cd48fa
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:57:09.222Z

## 実行結果

固定版 26d9455 と 81a55d6 をソース比較した。15ファイルすべてについて入口と主な対応先を確認したが、全分岐と旧データの網羅的な同等性は確認できていないため、該当項目は保留とした。RustのBrowserルートはBrowserStateが構成された場合に通常起動から接続される。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- git cat-file、git show、git grep、git diff を指定SHAに対して実行: 両SHAが存在することを確認。指定範囲のソースを読み取り専用で比較した。実行時検証は契約の対象外。

## Findings

- 報告（未検証）: 1 | 旧試験・ライブラリ限定 | 旧:control-plane/scripts/quality/build-database-gate-tests.ts:5 | 配布:scripts/quality/build-database-gate-tests.ts:5、package.json:56 | 旧DB gateの登録を読み、対象TypeScriptテストをコンパイルしaliasを書き換えて出力の存在を検証する補助。両固定版で同ファイルに差分はなく、配布版にも残るテスト用ビルド処理でありRust製品機能ではない。
- 報告（未検証）: 2 | 旧試験・ライブラリ限定 | 旧:control-plane/scripts/quality/database-gate-test-paths.ts:109 | 配布:scripts/quality/database-gate-test-paths.ts:109、scripts/quality/run-compiled-tests.ts:111 | 登録されたDBテストパスを正規化し重複を拒否、通常テストから登録済みテストを除外する補助。両固定版で同ファイルに差分はなく、配布版テスト実行器から呼ばれる。
- 報告（未検証）: 3 | 保留 | 旧:control-plane/src/app/api/projects/[projectId]/dashboard/route-implementation.ts:26 | 配布:crates/awop-control-plane/src/browser_dashboard.rs:83、crates/awop-control-plane/src/browser_dashboard.rs:291 | 認証・PROJECT_VIEW認可、ダッシュボード取得、存在しない対象や読取失敗の応答に対応する入口はある。旧ダッシュボードの全投影項目、旧データと各失敗分岐の同等性には旧read実装とRustの各dashboardモジュールの照合が必要。
- 報告（未検証）: 4 | 対応確認 | 旧:control-plane/src/app/api/projects/[projectId]/dashboard/route.ts:1 | 配布:crates/awop-control-plane/src/browser_dashboard.rs:77、crates/awop-control-plane/src/http.rs:167、crates/awop-control-plane/src/main.rs:267 | 旧GET公開に対してRustでGETルートを登録し、BrowserStateが構成された通常起動で結合する。レスポンスのno-storeはbrowser_dashboard.rs:68で設定される。
- 報告（未検証）: 5 | 保留 | 旧:control-plane/src/app/api/projects/[projectId]/human-gates/[humanGateId]/route-implementation.ts:129 | 配布:crates/awop-control-plane/src/human_gate_write.rs:33、crates/awop-control-plane/src/human_gate_decision.rs:95、crates/awop-control-plane/src/human_gate_resubmit.rs:163 | CSRF、認証、ゲート読取、判断と再提出、更新後の投影に対応する入口がある。旧は書込み後の再読取・直列化失敗でもエラーを返し得る一方、Rustは更新後投影をcommit前に行う。各判断の監査・失敗時副作用と旧データ分岐を確定するには旧Repository実装まで比較が必要。
- 報告（未検証）: 6 | 対応確認 | 旧:control-plane/src/app/api/projects/[projectId]/human-gates/[humanGateId]/route.ts:1 | 配布:crates/awop-control-plane/src/browser_gates.rs:530、crates/awop-control-plane/src/http.rs:172 | 旧POSTの公開に対応してRustはwriteをPOSTへ登録し、BrowserStateがある通常起動のルーターに結合する。操作内容の完全性は番号5で保留。
- 報告（未検証）: 7 | 保留 | 旧:control-plane/src/app/api/projects/[projectId]/human-gates/route-implementation.ts:455 | 配布:crates/awop-control-plane/src/browser_gates.rs:465、crates/awop-control-plane/src/browser_gates.rs:487 | 認証・閲覧認可、可視ゲートの取得、担当分を先に並べる一覧とactorContextを確認。旧Repositoryの可視性条件および認可失効時の全分岐との同等性には旧read RepositoryとRustのSQLの照合が必要。
- 報告（未検証）: 8 | 保留 | 旧:control-plane/src/app/api/projects/[projectId]/human-gates/route-input.ts:376 | 配布:crates/awop-control-plane/src/human_gate_decision.rs:11、crates/awop-control-plane/src/human_gate_resubmit.rs:163、crates/awop-control-plane/src/human_gate_write.rs:45 | APPROVE、REJECT、RETURN、ESCALATE、RESUBMITの分岐と入力検査の入口は存在する。安全なJSON、長さ・重複・任意項目、旧形式ごとの受理境界を確定するには両パーサーの全条件の照合が必要。
- 報告（未検証）: 9 | 一部欠落 | 旧:control-plane/src/app/api/projects/[projectId]/human-gates/route-serialization.ts:523 | 配布:crates/awop-control-plane/src/browser_gates.rs:89、crates/awop-control-plane/src/browser_gates.rs:438、crates/awop-control-plane/src/browser_gates.rs:465 | 旧は複数のapprover別名が存在すると先頭の値を採用するが、Rustは別名がちょうど1つのときだけ受理する。複数別名を持つ旧データはRustで投影失敗または一覧の可視性判定から除外され得る。その他の投影と操作結果の全分岐は未照合。
- 報告（未検証）: 10 | 対応確認 | 旧:control-plane/src/app/api/projects/[projectId]/human-gates/route.ts:1 | 配布:crates/awop-control-plane/src/browser_gates.rs:530、crates/awop-control-plane/src/http.rs:172 | 旧一覧GETに対応するRustルートがBrowserState付き通常起動に結合される。一覧の内容の完全性は番号7と9を参照。
- 報告（未検証）: 11 | 保留 | 旧:control-plane/src/app/api/projects/[projectId]/tasks/[taskId]/comments/route-implementation.ts:175 | 配布:crates/awop-control-plane/src/browser_comments.rs:145、crates/awop-control-plane/src/browser_comments.rs:182 | 認証・閲覧認可、対象確認、一覧、CSRF付き追加、順序採番と201応答がある。旧は追加結果を受け取った後に直列化する一方、Rustは直列化後にcommitする。旧append内部のcommitと失敗時副作用、旧タスク詳細読取が失敗する場合との差を確定するには旧operationとRepositoryの照合が必要。
- 報告（未検証）: 12 | 保留 | 旧:control-plane/src/app/api/projects/[projectId]/tasks/[taskId]/comments/route-serialization.ts:167 | 配布:crates/awop-control-plane/src/browser_comments.rs:50、crates/awop-control-plane/src/browser_comments.rs:119 | ID、本文、表示名、sequence、日時の検査とno-store応答、文字列化したsequenceに対応する処理がある。旧レコードの厳密なキー検査や異常データごとの応答差はSQLの型・結合条件を含めた追加照合が必要。
- 報告（未検証）: 13 | 対応確認 | 旧:control-plane/src/app/api/projects/[projectId]/tasks/[taskId]/comments/route.ts:1 | 配布:crates/awop-control-plane/src/browser_comments.rs:25、crates/awop-control-plane/src/http.rs:167 | GETとPOSTをRustルートに登録し、BrowserState付き通常起動で結合する。各操作の完全性は番号11と12で保留。
- 報告（未検証）: 14 | 保留 | 旧:control-plane/src/app/api/projects/[projectId]/tasks/[taskId]/route-implementation.ts:26 | 配布:crates/awop-control-plane/src/browser_dashboard.rs:91、crates/awop-control-plane/src/browser_dashboard.rs:291 | 認証・PROJECT_VIEW認可、project内taskの存在確認と詳細取得の入口がある。旧タスク詳細の全投影項目、旧データおよび各読取失敗分岐の同等性には旧read実装とRustの詳細モジュールの照合が必要。
- 報告（未検証）: 15 | 対応確認 | 旧:control-plane/src/app/api/projects/[projectId]/tasks/[taskId]/route.ts:1 | 配布:crates/awop-control-plane/src/browser_dashboard.rs:77、crates/awop-control-plane/src/http.rs:168 | 旧task詳細GETに対応するルートがBrowserState付き通常起動で結合される。詳細内容の完全性は番号14で保留。

## Follow-up

- 保留項目を確定するには、各旧Repositoryと配布RustのDB mutation、監査、旧データの投影・認可・失敗分岐を固定SHAで追加照合する。
