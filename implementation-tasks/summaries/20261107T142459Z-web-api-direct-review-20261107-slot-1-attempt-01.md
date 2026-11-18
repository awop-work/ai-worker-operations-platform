# web-api-direct-review-20261107 実行Summary

- Task: web-api-direct-review-20261107
- Worker: slot-1
- Attempt: 3a902971-44d2-4af2-ab0e-4214517e4a71
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-07T14:24:59.031Z

## 実行結果

候補差分に動作上の回帰は確認されなかった。変更されたDashboardの解析例外の再送出には、リポジトリに残る回帰テストが不足している。

## 変更Path

- なし

## 検証

- shasum -a 256（候補、Smoke、現行および候補後ファイル）: 候補とSmokeは指定ハッシュに一致。現行3ファイルと候補後3ファイルもマニフェストに一致した。
- ソースと既存検証記録の読み取り: テスト、Browser、Build、外部サービス、DBは実行していない。

## Findings

- 報告（未検証）: [P2: テスト不足] 候補のDashboard共通処理は、解析中の例外を旧propagateUnexpected経由から直接再送出へ変更する（candidate after/src/app/project-dashboard/project-dashboard-api.ts:1262）。追加テストはクライアント呼び出し自体の例外と失敗結果だけを扱うため、成功応答の解析失敗を誤って別のエラーに変換する回帰を検出できない。既存のtests/project-dashboard/api.test.tsもgetDashboard/getTaskの解析失敗をAPI経由で検証していない。提案: 例えばgetTaskへ別Projectまたは別TaskのDTOを返し、PROJECT_DASHBOARD.PROJECT_SCOPE_MISMATCHが呼び出し元へ届くことを既存APIテストで確認する。140ケースの隔離比較は報告されているが、永続する回帰テストではない。
- 報告（未検証）: 観察: 現行Dashboardの汎用失敗はError(failure.code)、予期しない例外は同一オブジェクトの再送出であり、候補も同じ。getProjectsの401/403特別分類と、個別ハンドラーを持つ操作は維持される（src/app/project-dashboard/project-dashboard-api.ts:1245、:1261、:1303）。Mapの4つのGETは既存のclientFailureCodeを同じ引数で呼び、同じPROJECT_MAPエラーを同じcatch境界の外で生成する（src/app/project-maps/project-maps-api.ts:171、:198、:334）。差分に要求先や要求順の変更はない。
- 報告（未検証）: 観察: 共通Browser API Clientはsame-origin credentials、no-store、APIパス制限を維持する（src/browser/api-client.ts:12、:52）。提供された境界検証記録の36ケースは実Clientと模擬HTTP応答を使った比較であり、実Browser、Control Plane、DBの結果ではない。既存Map APIテストは解析設定の403/404/409/503分類などを確認する（tests/project-maps/api.test.ts:351）。
- 報告（未検証）: 観察: 最終SmokeソースはDashboardの503とloading終了、Mapの503と失敗表示、正常なMap・Draft操作を確認する構成である（web-browser-registration-probe-20261107.ts:310、:630、:745）。応答はtests/preview/server.ts:301および:447のPreview fixtureによるもので、実Control Planeや実DBの検証ではない。候補適用後のBrowserとBuildは未実行。
- 報告（未検証）: SHA-256: candidate.patch be955a0c1f1b5345a75b3ad5dcd8d24e007c7d0dcde9290dd6b6be7d3ea2ba8a; browser probe 60413b6c2beb4b74d7ae75734379e6683c681970ce211de24fca04bfa330d3fa。
- 報告（未検証）: SHA-256 現行→候補後: project-dashboard-api.ts aba3f6a9fe73bc30f8bd5f15c5ef782bef48175d97db222c502024d152c09e22 → 30327cc26a919896f16d56b55bfbd3e92cc6e3ba8a8b1e1db6a1ca3278dec065; project-maps-api.ts 1bd0fa1af83d43d4aeef1179ae0b4e5ee5c2b705634a0cbb6f6e83dcbbd737cd → 97bbbba148dcbbafc1a9d9f2bbc5a4ac5dd3f7036555485987c2231c57d5adb0; dashboard api.test.ts 880e02928dece8de344cbf3ab2cde5c83c16863957820bd49b6a3b510c90e5cd → 607647bcbc3ddf36eeacb88a49425499070513010b08ae01ee3ebe91863aae8b。
- 報告（未検証）: その他の確認ソース SHA-256: src/browser/api-client.ts 6dfa4fc6d3f32293747a9542355c3cdccea538c504718efd62a6e558057fab78; tests/project-maps/api.test.ts 509e75eb4f7c5c246a4eedcbf6b39304d384a1745b68d6378a16fb6399d45aaa; tests/preview/browser-smoke.ts 746205f1e236902d0e4bc979f8995ab54cd1980768bf60994348f42254e6f22b; tests/preview/fixtures.ts df970e1a98fad5d5e0ea868091450d72e4e5697b2bc2cfcc2e642c680d9cc7cf。

## Follow-up

- 候補適用時に解析失敗のAPI回帰テストを追加または既存テストを更新し、最終Snapshotで依頼済みのBrowserと広範な検証を行う。
