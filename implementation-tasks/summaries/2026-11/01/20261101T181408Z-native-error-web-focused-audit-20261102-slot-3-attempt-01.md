# native-error-web-focused-audit-20261102 実行Summary

- Task: native-error-web-focused-audit-20261102
- Worker: slot-3
- Attempt: 05d0aed6-ff29-4a7e-a853-9e3199b8fe92
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-11-01T18:14:08.817Z

## 実行結果

読み取り専用の調査で、固定メッセージの例外でも本番の分類や表示に使われる例を確認した。Runner配布情報の例外は本番UI経路ではメタデータを保持せずに単純化できる候補だが、既存テストが公開されたパーサーの例外識別を検証しているため、完全な挙動維持を断定できない。全ファクトリーの個別コード・消費箇所・ハッシュの照合は未完了。

## 変更Path

- なし

## 検証

- rg searches across src, tests and repository TypeScript/JavaScript files; targeted source and requirements inspection; shasum -a 256 on selected sources and tests: 読み取りのみ。指定に従いテスト、ビルド、ネットワーク接続は実行していない。scripts ディレクトリは存在しない。検索出力の一部は件数超過で切り詰められたため、全候補の個別追跡完了は主張しない。

## Findings

- 報告（未検証）: 観測: src/app/tagged-error.ts:10 の createTaggedError は Error を生成せず、凍結された {_tag, code, ...fields} を返す。例外として投げられるほか、src/app/project-settings/project-settings.tsx:708 や src/app/project-maps/project-maps.tsx:458 では画面状態に直接保存される。これらを一括して throw new Error に置換すると状態表現とガードが変わる。
- 報告（未検証）: 観測: tagged-error 利用ファクトリーは RequestContractApproval、Finalizer、ProjectSettings、ProjectDashboard、HumanGates、RunnerAvailability、CurrentUser、RunnerRegistrationRemoval、RunnerPairingCode、CurrentUserRunnerSettings、RequestCenter、PersonalRunnerSettings、RunnerSettingsApi、InviteAcceptance、ProjectMapsParse、ProjectMaps の各エラー。例えば project-settings.tsx:1284 は VERSION_CONFLICT、HumanGates.tsx:661 は CONFLICT、request-center.tsx:344 は ACCESS_DENIED で処理を分岐する。分類と画面動作を保たずに直接 Error 化することはできない。
- 報告（未検証）: 観測: src/app/project-maps/project-maps-logic.ts:492 の createProjectMapsParseError は固定コード INVALID_RESPONSE の tagged object で、同ファイルに74箇所の throw 呼び出しがある。project-maps-api.ts:181 と :193 はこのタグを INVALID_RESPONSE に変換し、未知の例外は UNAVAILABLE に変換する。単純な new Error への置換では不正応答が利用不能に誤分類される。tests/project-maps/logic.test.ts は拒否経路とガードを検証する。安全な変更には区別を保持する別の仕組みが必要であり、単純置換は推奨しない。
- 報告（未検証）: 観測と候補: src/app/runner-settings/runner-settings-logic.ts:83 の createRunnerReleaseMetadataError は INVALID_RESPONSE または UNSAFE_DOWNLOAD_LINK を message と code に持つ WeakSet 登録 Error。:172、:508–:602 で生成し、:560 は発行済み例外を同一オブジェクトのまま再送出する。本番の呼び出し元 :648–:651 はいずれの例外も PersonalRunnerSettingsError(INVALID_RESPONSE) に変換し、runner-settings-api.ts:44 は画面向けに正規化する。提案: 本番UI経路に限定すれば各生成を同じメッセージの new Error に置き換え、URL検証の catch は UNSAFE_DOWNLOAD_LINK に変換できる。全URL・パス・署名・公証の検証条件は維持する。ただし tests/runner-settings/logic.test.ts:205–:223 は発行済みエラーの同一性と偽装エラーの区別を明示的に検証し、parseRunnerReleaseMetadata は export されている。これらの契約変更の許容範囲は未解決であり、無条件に安全とは断定しない。
- 報告（未検証）: 観測と候補: src/app/request-impact-analysis-api.ts:24 の invalid() は固定 INVALID_RESPONSE を投げるだけの wrapper。パースの形状・文字列・パスの拒否および :75–:77 の不正応答で使用される。request-impact-analysis.tsx:49 は発行済み ACCESS_DENIED のみを特別表示し、INVALID_RESPONSE と未知の例外は同じ再取得メッセージにする。提案: 本番UI経路については invalid() の各呼び出しを throw new Error("INVALID_RESPONSE") に置き換える候補。ただし export された parseImpactAnalysisResponse の利用者や tests/request-impact-analysis.test.ts:31、:64 は発行元ガードと code を確認するため、その例外契約を変更してよいかは未解決。ACCESS_DENIED の WeakSet 識別と表示、入力検証は維持する。
- 報告（未検証）: 観測: src/app/project-dashboard/project-dashboard-api.ts:647 と :1176 に固定 INVALID_RESPONSE を投げる即時実行 wrapper がある。投げる値は ProjectDashboardError で、project-dashboard.tsx:321 や project-entry.tsx:88 のガードが消費する。提案: 三項式を if 文にして throw createProjectDashboardError("INVALID_RESPONSE") と直接書く整理は可能だが、native Error への単純置換は分類を変える。
- 報告（未検証）: 観測: src/browser/api-client.ts:12–:25 は WeakSet で発行元を識別し、code、status、serverCode を持つ Error を生成する。例えば project-settings-api.ts:1203、request-center-api.ts:292、task-assignee-api.ts:140 が認可・競合・入力不正等の分類に使用する。直接 Error へ置換してはならない。
- 報告（未検証）: 観測: src/app/project-dashboard/task-assignee-api.ts:21–:33 の固定メッセージ TASK_ASSIGNMENT_RECEIPT_REJECTED は Error に reasonCode と retryAt を付け、:160 で送出する。:135–:139 は WeakSet による識別後、それらを使って具体的な復旧案と再試行時刻を表示する。requirements/05-local-runner.md:90 も拒否理由と再試行可能時刻を要求するため、直接 Error 化で情報を失ってはならない。
- 報告（未検証）: 観測: request-impact-analysis-api.ts:14–:20 の WeakSet は ACCESS_DENIED を画面で識別するために使われる。runner-settings-logic.ts の WeakSet と task-assignee-api.ts の WeakSet、browser/api-client.ts の WeakSet を含め、検索上の Object.assign(new Error(...)) はこれら4系統。WeakMap による該当生成は検索で見つかっていない。
- 報告（未検証）: 対象の主要ハッシュ SHA-256: src/app/tagged-error.ts cf13d1373c83834f94e93ad572ce64eed95f15390e028737bd9aa0b88ec992fb; src/app/project-maps/project-maps-logic.ts 7a2954a7b8b6b2b52ce58ca776b8b88c8e609d409ac23e454083b25f9c58e66b; src/app/project-maps/project-maps-api.ts 99f9cc3fdd1c7d02c34708a0d3a46d19df9066334806791408d24c8181184c84; src/app/runner-settings/runner-settings-logic.ts 262bcdf653d067491f02b2b7734532d7f805afd4f3e50708d6fe7ec6072b991f; src/app/request-impact-analysis-api.ts 236c20ae282fbe139b2e77ee3d483206c29e6649739fa7ef5523db7f6b4dc44a; src/app/request-impact-analysis.tsx aafe62bb9f318ce053ff1e1d6060f1337ed4179d60ad04c873997b1e27fdacdd; src/app/project-dashboard/task-assignee-api.ts fdf0f1bb9c919e9643413a0cf6ea5ce5282ad0851ceb5c85fb5aa1eb68792c80; src/browser/api-client.ts b7f3d1d44be3569f7f67c4802e9b5f3508b81f00a3e52f6b8e03a47140df7be4.
- 報告（未検証）: 関連テストの SHA-256: tests/project-maps/logic.test.ts 94d4b1650ed78ca96905d4541054486cb3d9bbee6ba763b99ad9b3ab378fa87a; tests/runner-settings/logic.test.ts a4a5be99e3c0ea90c670a2f18f911ca8c2e374d869bd595f7a2e97b366010a2d; tests/request-impact-analysis.test.ts db9837bbc6abf65cdb5cd3568d1afc6d917597f0677c2308fa497b272a2ac947; tests/project-dashboard/task-assignee-api.test.ts e23e0b52c7057aa05af199637a033c2fd2120c718d49daea638383b5b828ae7f.
- 報告（未検証）: 検索範囲と限界: src 全体に対して throw、Error の生成、Object.assign、WeakSet／WeakMap、tagged-error およびファクトリー名を検索し、テストと requirements の関連箇所を参照した。文字列検索では別名、動的参照、異なる構文を完全には排除できず、全 tagged-error 利用者の個別コード・消費・テスト・ハッシュは照合できていない。nested guidance の検索では src、tests、.agents に該当ファイルは見つからなかった。

## Follow-up

- 残る tagged-error ファクトリーそれぞれの全コード、生成・消費箇所、関連テストおよびソースハッシュを個別に照合する。
- export されたパーサーの例外 identity・code・name と既存テストが維持対象かを確認してから、Runner配布情報と影響分析の候補を確定する。
