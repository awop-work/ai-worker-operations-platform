# port-dashboard-projections-batch-v5 実行Summary

- Task: port-dashboard-projections-batch-v5
- Worker: slot-1
- Attempt: 2f4548f3-5c68-4678-9448-bf0ad9144447
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T05:38:55.944Z

## 実行結果

6ファイルの対応するRust製品経路と既存の照合結果を特定した。Evidence表示の既知差を確認したが、表示項目と未設定時の全条件の照合は完了していない。Control Planeの確認時HEADは3dc0c73554354d78095da29ef63d72f339b6bad8、照合資料の確認時HEADは5745daea6056a689a71450e2ec438f8c9a3c7500。HEADは作業ツリーが無変更であることを意味しない。

## 変更Path

- なし

## 検証

- 読み取り専用のソース・既存照合資料の確認: 製品、テスト、DBは実行していない。既存の判定済みケースは再試験していない。

## Findings

- 報告（未検証）: 既存比較の記録：確認済みEvidenceの本文が「Checked /api/health」の場合、旧表示はその文、RustはEvidence種別の「OTHER」になる。本文が空文字の直接文字列では旧は変換エラー、Rustは「OTHER」。通常文、日本語、空白1文字、文中の相対ファイル名などは一致と記録されている。これは既存比較の結果であり今回の実測ではない。docs/migrations/rust/2026-11-30-parity/dashboard-evidence-comparisons.tsv:2、:24、:56、:57。Rustの表示用判定はcrates/awop-control-plane/src/browser_dashboard.rs:99とbrowser_dashboard_details.rs:352。
- 報告（未検証）: route-serialization.ts：旧はタスク、依存、Queue、待機、Runner、Artifact、Evidenceなどを表示用に変換し、未指定のartifactsとevidenceを空配列、未指定の統合確認とMap承認をnullにする。無効な必須項目や不正な任意項目はタスク全体を拒否する。src/app/api/projects/dashboard-read/route-serialization.ts:283。RustはDBから各表示を集め、未取得の配列を空配列、個別表示をnullとしてタスクに組み立てる。crates/awop-control-plane/src/browser_dashboard.rs:202、:384。Evidence以外の各項目の全値・失敗時挙動は未照合。
- 報告（未検証）: route-serialization-primitives.ts：旧は空文字・制御文字・8192 UTF-16単位超を拒否し、未指定またはnullの任意文字列をnullにする。src/app/api/projects/dashboard-read/route-serialization-primitives.ts:41、:53。Rustの共通表示文字列検査は同様の長さ・制御文字に加え、特定位置の絶対パスも拒否する。crates/awop-control-plane/src/browser_dashboard.rs:99。関数単体の差が製品入力から到達可能かはEvidenceの既存比較以外は未確認。
- 報告（未検証）: route-serialization-task-details.ts：旧はMapのinitialAnalysis、baseline、draft、updateStatusをそれぞれ未指定ならnullとし、validation、operation、cancelCleanupを検証する。src/app/api/projects/dashboard-read/route-serialization-task-details.ts:95、:119、:132、:150。RustはMap rootがないとnull、対象Repositoryがないと3項目nullとupdateStatus=UNINITIALIZEDを返し、Commandがない実行のoperationはreceiveなどをnullにしてstageをreceiveDisabledReasonに使う。crates/awop-control-plane/src/browser_dashboard_maps.rs:15、:36、browser_dashboard_execution.rs:138。旧読取モデルの生成条件との照合、特にMap未初期化・操作未設定・cleanupの各状態は未完了。
- 報告（未検証）: route-serialization-integration.ts：旧は統合確認のwaiting、snapshot、candidate、evidenceおよび確認可否を検証し、canConfirm未指定時はfalseとする。src/app/api/projects/dashboard-read/route-serialization-integration.ts:238、:315。Rustは対象待機状態またはREVIEWかつRunner offlineで、対応する確認済みsnapshotとintegration Evidenceがある場合に表示を構築する。crates/awop-control-plane/src/browser_dashboard_integration.rs:20、:63。既存資料は適合EvidenceのDashboard表示を確認済みとするが、候補・任意項目・不正値の全組合せは未照合。docs/migrations/rust/2026-11-30-parity/findings.md:77。
- 報告（未検証）: route-serialization-map-change-approval.ts：旧は承認状態、対象Change Set、理由、Evidence、照合結果、APPROVE・REJECT・RETURNを検証し、不正なら投影を拒否する。src/app/api/projects/dashboard-read/route-serialization-map-change-approval.ts:44。Rustは対象の照合結果と理由を生成し、同じ3操作とrequiresApproval=trueを含めてスキーマ検証する。crates/awop-control-plane/src/browser_dashboard_map_approval.rs:512、:539。各理由コード、空や欠損のEvidence、承認者未設定時の製品経路は未照合。
- 報告（未検証）: route-input.ts：旧はCookieとセッション形状を検査し、未認証・認可拒否をnot found、認証処理例外などをunavailableに分け、Project IDと認可結果を結び付ける。src/app/api/projects/dashboard-read/route-input.ts:115、:149、:178。RustはID検査後に認証し、未認証とPROJECT_VIEW拒否をNotFound、認証基盤障害をUnavailableに分ける。crates/awop-control-plane/src/browser_dashboard.rs:291。無効IDのHTTP応答、セッション失効や認可競合の詳細な同等性は未照合。
- 報告（未検証）: 既存のsource-behavior-index.tsv:128、:130には6対象とも「部分照合」と記録されている。文字列や項目名の存在数は挙動一致の証拠にはならない。

## Follow-up

- 残る照合では、各旧読取モデルの生成条件からRustのSQL・投影・最終応答まで追い、未設定、無効値、権限・状態別の最小条件を比較する。特にMap初期状態、承認理由・Evidence、統合確認候補、操作・cleanup、IDと認証エラーが未完了。
