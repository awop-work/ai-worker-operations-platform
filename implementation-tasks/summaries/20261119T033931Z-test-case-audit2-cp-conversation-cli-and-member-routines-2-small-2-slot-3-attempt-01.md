# test-case-audit2-cp-conversation-cli-and-member-routines-2-small-2 実行Summary

- Task: test-case-audit2-cp-conversation-cli-and-member-routines-2-small-2
- Worker: slot-3
- Attempt: ed984349-3407-4c87-ae56-faf725dd9ca4
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:39:31.574Z

## 実行結果

指定された16宣言を固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f で照合した。判定は残す8件、削除可8件。リポジトリの変更やテスト実行はしていない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-09-21-c10-control-provider-policy.test.ts|39|削除可|認証済みCLIの許可と監査内容は現行入力だが、公開経路と実DBを通る代替がある。ラッパー固有の呼出しは製品経路で使われない|src/control-server/provider-permission.ts:493、src/control-server/runner-transport/task-transport.ts:1864、tests/integration/awop-09-21-c10/control-provider-policy.test.ts:426、tests/integration/awop-09-21-c10/control-provider-policy.test.ts:587: 照合済み。代替のDB統合テストは環境条件によってskipされるため、削除後の検証では実行条件の充足が必要。
- CASE|tests/unit/awop-09-21-c10-control-provider-policy.test.ts|54|残す|未認証CLIを許可すると不正な実行結果を受理し得る。4条件のうちTaskと2つのBindingのfalseは現行の監査入力組立てでは作られず、その個別分岐は製品経路の直接検証ではない|src/control-server/runner-transport/task-transport.ts:1830、src/control-server/runner-transport/task-transport.ts:1864、src/control-server/provider-permission.ts:973、requirements/09-interface-and-artifacts.md:154: 照合済み。宣言全体は残す判定であり、4条件すべてが現行経路から到達可能という意味ではない。
- CASE|tests/unit/awop-09-21-c10-control-provider-policy.test.ts|70|削除可|旧permissionフィールドを内部認可入力へ追加するケースは型を迂回して作られ、現行経路は必要なフィールドだけを組み立てる。公開入力として旧フィールドの拒否を観測するケースではない|src/control-server/runner-transport/task-transport.ts:1830、src/control-server/provider-permission.ts:905、tests/unit/awop-09-21-c10-control-provider-policy.test.ts:70: 照合済み。
- CASE|tests/unit/awop-09-21-c10-control-provider-policy.test.ts|100|削除可|同じExecutionの監査事実保存と再送の冪等性が壊れると監査が欠落・重複するが、実DB統合テストが保存値、件数、再送を照合する|tests/integration/awop-09-21-c10/control-provider-policy.test.ts:426、tests/integration/awop-09-21-c10/control-provider-policy.test.ts:465: 照合済み。代替のDB統合テストをskipせず実行する必要がある。
- CASE|tests/unit/awop-09-21-c10-control-provider-policy.test.ts|132|削除可|同じExecutionに異なるProviderを再送した場合の監査事実の衝突拒否は、実DB統合テストが同じ変更と件数を確認する|tests/integration/awop-09-21-c10/control-provider-policy.test.ts:478、src/control-server/persistence/provider-permission/execution-provider-audit-repository.ts:260: 照合済み。代替のDB統合テストをskipせず実行する必要がある。
- CASE|tests/unit/awop-09-21-c10-control-provider-policy.test.ts|154|削除可|未認証CLIを監査repositoryへ直接渡す入力は、現行製品経路では事前認可で拒否されcaptureに到達しない。公開経路の未認証拒否は54行の判定とは別に維持すべき観測である|src/control-server/runner-transport/task-transport.ts:1857、src/control-server/runner-transport/task-transport.ts:1864、src/control-server/persistence/provider-permission/execution-provider-audit-repository.ts:235: 照合済み。54行は内部判定の検証であり、公開経路全体の代替とは主張しない。
- CASE|tests/unit/awop-09-21-c10-control-provider-policy.test.ts|172|削除可|同時挿入の一意制約違反と保存障害は内部で異なる文言になるが、現行の製品呼出しは両方を同じingress拒否に変換する。この宣言は公開結果や保存されなかった状態を検証しない|src/control-server/persistence/provider-permission/execution-provider-audit-repository.ts:267、src/control-server/runner-transport/task-transport.ts:1868: 照合済み。競合時の公開結果や秘密情報非露出の検証は、この宣言の削除可否とは別の観測である。
- CASE|tests/unit/awop-09-21-c13-d1-specification-intent-review-ingress.test.ts|112|残す|Runnerの仕様意図レビュー結果が公開会話契約を通らないと結果を配送・保存できない。正常なレビューのparse、serialize、commandとの照合をまとめて確認する|src/control-server/runner-transport/request-conversation-transport.ts:390、src/control-server/runner-transport/request-conversation-transport.ts:614、src/control-server/persistence/specification-intent-review-repository.ts:164: 照合済み。Request Planの近いケースは結果受理を確認するが、この宣言のシリアライズ観測と同一ではない。
- CASE|tests/unit/awop-09-21-c13-d1-specification-intent-review-ingress.test.ts|137|残す|Runner結果のレビュー根拠に秘密情報らしい値が含まれた場合、契約検証が失敗しなければ保存境界へ流れるおそれがある|tests/unit/awop-09-21-c13-d1-specification-intent-review-ingress.test.ts:137、src/control-server/runner-transport/request-conversation-transport.ts:390、requirements/03-request-contract.md:86: 照合済み。
- CASE|tests/unit/awop-09-21-c13-d1-specification-intent-review-ingress.test.ts|156|残す|結果外側のRequest Versionとレビュー根拠内のVersionが食い違う入力を拒否しないと、異なる版の根拠を結び付け得る。DBの現行Requestとのstale検証とは別の不一致である|tests/unit/awop-09-21-c13-d1-specification-intent-review-ingress.test.ts:156、tests/integration/awop-09-21-c13-d1/specification-intent-review.test.ts:640、src/control-server/runner-transport/request-conversation-transport.ts:390: 照合済み。
- CASE|tests/unit/awop-09-21-c13-d1-specification-intent-review-ingress.test.ts|165|残す|認証済み配送結果のProject、Requester、Runner、Session、Generationが保存先へ渡らない、または保存結果が返らないと後続の衝突判断が誤る。近いRequest Planテストはingress自体を置き換えている|src/control-server/request/request-plan-control.ts:2453、src/control-server/request/specification-intent-review-ingress.ts:30、tests/unit/awop-09-21-c2-request-plan-control.test.ts:1201: 照合済み。
- CASE|tests/unit/awop-09-21-c13-d1-specification-intent-review-ingress.test.ts|189|残す|保存先のstale拒否がingressで失われると、呼出し側が古い結果を正しく拒否できない。DBテストはrepositoryの拒否を、Request Planテストはmock ingressの拒否分類をそれぞれ検証する|src/control-server/request/specification-intent-review-ingress.ts:30、src/control-server/request/request-plan-control.ts:2471、tests/integration/awop-09-21-c13-d1/specification-intent-review.test.ts:645、tests/unit/awop-09-21-c2-request-plan-control.test.ts:1181: 照合済み。
- CASE|tests/unit/awop-09-21-c13-d1-specification-intent-review-ingress.test.ts|201|削除可|null repositoryは型を迂回した構成入力であり、現行の本番compositionはrepositoryを生成して渡す。利用者の会話入力や権限状態によって発生する拒否ではない|tests/unit/awop-09-21-c13-d1-specification-intent-review-ingress.test.ts:201、src/control-server/request/request-production-composition.ts:651: 照合済み。
- CASE|tests/unit/awop-09-21-c6-d0/conflict-projection.test.ts|75|残す|Requester向け仕様衝突の保存済み対象・根拠・承認者が欠落すると、判断画面で比較対象や判断者を誤認し得る。近いcollection routeテストはrecommendationなどを確認するが、対象と既存仕様Evidenceの全観測を代替しない|tests/unit/awop-09-21-c6-d0/conflict-projection.test.ts:75、tests/integration/awop-09-21-c6-d0/human-gate-route-projection.test.ts:73、src/app/api/projects/[projectId]/human-gates/route-serialization.ts:449: 照合済み。
- CASE|tests/unit/awop-09-21-c6-d0/conflict-projection.test.ts|101|残す|Project優先順位の衝突で承認者IDがnullでも、明示されたPROJECT_ADMINとエスカレーション推奨を公開しなければ適切な判断先が分からない。保存テストはDB上の値であり公開projectionの代替ではない|src/control-server/gate/specification-conflict-gate-repository.ts:259、tests/integration/awop-09-21-c5/specification-conflict-gate.test.ts:449、src/app/api/projects/[projectId]/human-gates/route-serialization.ts:449: 照合済み。
- CASE|tests/unit/awop-09-21-c6-d0/conflict-projection.test.ts|125|残す|保存済み衝突データに任意項目が欠落、または不正なbasisがある場合に値を捏造せず不正値を閉じて扱い、別種Gateに衝突用項目を混入させない。保存データの読み出しで観測される|tests/unit/awop-09-21-c6-d0/conflict-projection.test.ts:125、src/app/api/projects/[projectId]/human-gates/route-serialization.ts:466、src/app/api/projects/[projectId]/human-gates/route-serialization.ts:540: 照合済み。

## Findings

- 報告（未検証）: 削除可はテスト宣言の監査上の判定であり、ファイルは編集していない。
- 報告（未検証）: C10の実DB統合テストは条件付きskipである。代替として依拠する場合、専用テストDBを用いた実行結果が必要。
- 報告（未検証）: 指定された16宣言はProvider認可、仕様意図レビュー、衝突Gate表示を対象とする。メンバー削除・Project削除の公開操作そのものを検証する宣言は含まれない。

## Follow-up

- なし
