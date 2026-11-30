# test-audit-control-plane-batch-114 実行Summary

- Task: test-audit-control-plane-batch-114
- Worker: slot-3
- Attempt: 99e869c3-8cdc-4445-ba8a-53054b02fe36
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:33:12.524Z

## 実行結果

読み取り専用の静的監査。対象は test 宣言6件、通常時に登録される実行ケースも6件。主分類は A:4、U:2、B/C/D/E/F:各0。ループはテストを追加登録せず、既存ケース内で複数入力を検証する。実行状況と検出価値は別軸であり、CIに含まれることは価値を、分類Aであることは実行成功を意味しない。

## 変更Path

- なし

## 検証

- 静的閲覧: 対象テスト、package.json、tsconfig.control-plane-tests.json、CI workflow、compiled test runnerと除外ロジック、関連requirements、Git HEAD/ref: 6宣言・6実行ケースを確認。テスト実行・外部接続は契約により実施せず。

## Findings

- 報告（未検証）: tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts:107 — A: retry中と上限時のPAUSED、次回試行、受領・AVAILABLE拒否、手動再試行、完了証跡とレビューのゲート、B-03形式の観測値を1ケースで検証する。根拠は spec/requirements/05-local-runner.md:104 および spec/requirements/12-acceptance-scenarios.md:99。注意: 期待値に本番の定数を用いるため、このケース単体では固定間隔が5秒、上限が4回であることを独立に保証しない。
- 報告（未検証）: tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts:278 — A: Cancel監査のactor・subject・event・安全なmetadata・日時の写像、監査契約の受理、危険なreasonの拒否および例外を投げるProxy入力の安全な失敗を検証する。spec/requirements/07-conflict-and-gates.md:368 は操作者・日時・理由の監査保存を要求する。複数の安全性と写像のassertionを含む。
- 報告（未検証）: tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts:359 — A: 未指定の既定理由、両理由の一致、優先側が有効でももう一方の不正値を拒否する入力境界を検証する。ケース内ループのパラメータは reason='/private' と reason='OTHER_REASON'、いずれも cancelReason='USER_REQUESTED'。ループ内でtestを登録しないため実行ケースは1件。
- 報告（未検証）: tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts:375 — A: 危険な監査metadataでappendしないことと、有効入力に対するappend失敗を握りつぶさず伝播することを検証する。監査の安全性と失敗伝播に関わるが、実DBのrollbackを証明するテストではない。
- 報告（未検証）: tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts:417 — U: 不正audit IDによるトランザクション失敗を診断observerによるfailureの書き換えや例外が置き換えないこと、およびobserverが呼ばれたことを検証。内部診断APIの重要性と同一境界の代替検出の有無について十分な根拠がないため、AやCと断定しない。
- 報告（未検証）: tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts:431 — U: repositoryの診断通知が該当失敗にのみ紐付くことを検証。ケース内パラメータは same、replace、reenter、retry の4種。same/retryで診断1件、replace/reenterで0件、retryのみ試行2回を検証する。各反復は別test登録ではなく1実行ケース。内部診断契約の重要性と重複の有無は未確定。
- 報告（未検証）: CI静的経路: .github/workflows/ci.yml:33-39 の check は RUN_DATABASE_INTEGRATION=0 で npm run check、package.json:51-53 はコンパイル後 test:run:regular、tsconfig.control-plane-tests.json:69 は対象unitを含み、scripts/quality/run-compiled-tests.ts:44-60,98-124 はcompiled testを探索して実行する。scripts/quality/database-gate-test-paths.ts:126-151 の除外は integration パスに限定され、同名integrationがCI gateに存在しても対象unitは除外されない。対象にはskip条件なし。ただしジョブ成功や実際の実行履歴は未確認。
- 報告（未検証）: 同名integrationは .github/workflows/ci.yml:90-92 にPR向けDB gateとして登録されるが、対象unitと境界・故障・観測結果が一致する代替と確認できないため B/E の根拠にはしていない。D/F も証拠なし。
- 報告（未検証）: 基準照合: 現在の develop ref は指定baseline 926772ffe2e8b13644de942190671860012db6c7 と一致。以後の変更の証拠は観察していないが、作業ツリー差分を独立に検証するコマンドは利用していない。

## Follow-up

- なし
