# cp-local-dashboard-contract-recheck 実行Summary

- Task: cp-local-dashboard-contract-recheck
- Worker: slot-1
- Attempt: 816e9bbe-19d5-49e8-9ba5-458f0e644ee8
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-26T12:32:48.107Z

## 実行結果

Dashboard と Task 詳細の読み取り経路を比較し、Map baseline の選択と権限判定に具体的な実装差を確認した。全フィールドと既存テストの網羅的な照合、実DBでの再現は未完了。

## 変更Path

- なし

## 検証

- 静的なソース・要件・既存テストの照合: 実施。テストやDB操作は実行していない。

## Findings

- 報告（未検証）: 【確認した差：Map baseline】Rust の crates/awop-control-plane/src/browser_dashboard_maps.rs:41 は対象 Repository・現行 generation の CURRENT Map Version を map_kind で絞らず、最新のものを baseline にする。旧版の src/control-server/persistence/project-dashboard-read-model-reader.ts:480 は REPOSITORY_CODE_GRAPH のみを取得し、project-dashboard-read-model-map-mapping.ts:447 で baseline を選ぶ。同一 Repository により新しい CURRENT IMPACT があると、Rust は IMPACT、旧版は REPOSITORY_CODE_GRAPH を返す。Rust の既存DBテスト browser_dashboard_maps.rs:235 は IMPACT を選ぶことを明示的に期待しており、単なるテスト不足ではなく期待値の不一致である。Dashboard と Task 詳細は browser_dashboard.rs:334 で同じ Map 読み取りを使用する。Map の正しい種類を要件・契約と照合してから、必要なら選択条件とテストを同時に修正する。局所検証では両種類が CURRENT の場合、コードグラフがない場合、旧 generation の場合を専用DBで比較する。
- 報告（未検証）: 【確認した差：権限】旧版の src/control-server/persistence/project-dashboard-read-model-reader.ts:390 は Map の開始可否と統合確認用 TASK_EXECUTE の判定で保存済み permission.enabled を参照し、行がない場合は既定値へフォールバックする。Rust の crates/awop-control-plane/src/browser_roles.rs:95 は該当行の存在を要求する一方、enabled を読まず固定 role matrix を使う。browser_dashboard_maps.rs:118 と browser_dashboard.rs:373 はこの判定を利用するため、保存行が無効または欠落した場合に canStart や統合確認の操作可否が異なり得る。固定 matrix が現行の意図なのか、旧データの enabled を尊重すべきかは確定できていない。対象要件・正式判断を確認し、active membership に対する enabled=false と権限行欠落を専用DBで比較する。
- 報告（未検証）: 【確認した共通点と空値】両経路は不正IDを 400、未認証・PROJECT_VIEW 拒否・対象なしを 404、読み取りや投影の失敗を 503 とし、no-store を返す。根拠は src/app/api/projects/dashboard-read/route-input.ts:149、route-response.ts:58、crates/awop-control-plane/src/browser_dashboard.rs:48 および :291。両実装とも Map Root がない場合は map=null、Assignee がない場合は null とする。Task 詳細でも両者は Project の全 Task 行を読み、対象外 Task の不正な基本投影が詳細応答を失敗させ得る。Rust はさらに REPEATABLE READ transaction 内で読み取りと認可を行う。
- 報告（未検証）: 【既存テストと未確認】crates/awop-control-plane/src/browser_dashboard.rs:585 は固定スキーマへの形状適合と一部の空値を確認するが、HTTP・DBを通る両実装の差分確認ではない。browser_dashboard_maps.rs:177 の Map 選択テストは専用 PostgreSQL fixture が必要として ignore されている。権限失効、公開エラー、空値、別 Task の不正データに対するエンドツーエンドの既存テスト網羅性は確認しきれていない。要件の requirements/09-interface-and-artifacts.md:48、:67、:73 は画面表示上の本人担当・Queue・概要の条件を示すが、API の全フィールドの正否をこれだけで断定できない。

## Follow-up

- Map baseline の種類と permission.enabled／固定 role matrix の現行仕様を、対象の ADR・正式 Ticket と照合する。
- 専用テストDBで Dashboard と Task 詳細の同一 fixture を Rust・旧版双方に与え、Map、空値、権限、404／503 を比較する。ignore されたDBテストの実行結果を通常のテスト成功と区別する。
