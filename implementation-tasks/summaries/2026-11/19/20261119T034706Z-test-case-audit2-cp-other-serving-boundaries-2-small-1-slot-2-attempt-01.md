# test-case-audit2-cp-other-serving-boundaries-2-small-1 実行Summary

- Task: test-case-audit2-cp-other-serving-boundaries-2-small-1
- Worker: slot-2
- Attempt: 9a5d39a0-a315-4bc6-8fcb-768d1c8665bc
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:47:06.329Z

## 実行結果

固定HEAD e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定16宣言を読み取り専用で判定した。製品経路上の境界とCIの故障検出を残し、合成入力または既存テストとの重複による削除候補を分けた。実行・ファイル変更・外部接続は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-02-10-project-creation-route.test.ts|56|残す|認証済み利用者の作成要求で、名前とセッションの受け渡しまたは201応答が壊れるとProjectを作成できない。Repositoryの成功テストだけではHTTP境界を検証しない|src/app/api/projects/creation-route-implementation.ts:162,200,208; tests/unit/project-repository.test.ts:342; spec/requirements/02-project-access.md:51: 静的照合
- CASE|tests/unit/awop-02-10-project-creation-route.test.ts|75|残す|CSRF欠落時に認証や作成へ進むと意図しないProject作成につながる。他ルートのCSRFテストはこの入口の適用を保証しない|src/app/api/projects/creation-route-implementation.ts:166,174,189,202; tests/unit/awop-09-23-project-deletion/route.test.ts:135: 静的照合
- CASE|tests/unit/awop-02-10-project-creation-route.test.ts|97|残す|セッションCookie欠落または空白名の要求が書き込みへ到達すると、未認証作成または不正名保存を招く。2条件とも実HTTP入力として到達可能|src/app/api/projects/creation-route-implementation.ts:79,177,185,197,202; spec/requirements/02-project-access.md:51: 静的照合
- CASE|tests/unit/awop-04-workflow-error-mapping.test.ts|15|削除可|accessor付き入力とRUNNER指定は呼出元が構築する内部入力では発生せず、不正IDも検証済みデータを経由する。非server actor拒否自体は別テストで検査済み。検査順の差は外部応答に直結しない|src/control-server/task-assignment/task-state-transition.ts:266,271,299; src/control-server/workflow/parent-task-replan-waiting.ts:771; src/control-server/task-assignment/task-state-lifecycle.ts:471; tests/unit/awop-04-01-D1-transition-guard-history.test.ts:58,72: 静的照合
- CASE|tests/unit/awop-ci-database-startup.test.ts|85|残す|CIのDB起動成功時に専用loopback接続を環境へ公開できなければ必須DB検証が開始できない。実DBゲートは正常起動後にしか検査できない|.github/actions/setup-database-integration/action.yml:48,61,69,75,90; .github/workflows/ci.yml:66; package.json:44,52: 静的照合
- CASE|tests/unit/awop-ci-database-startup.test.ts|93|残す|DB起動時のディスク不足で無関係なDocker volumeをpruneする回帰は利用者データに影響する。正常起動テストは失敗経路の副作用を検査しない|.github/actions/setup-database-integration/action.yml:44,75,86; .github/workflows/ci.yml:66; tests/unit/awop-ci-database-startup.test.ts:18,93: 静的照合
- CASE|tests/unit/awop-session-activity-route.test.ts|25|残す|明示操作後に更新Cookieやidle期限、セキュリティ属性の受け渡しが壊れると利用中のセッションが継続できない。Cookie単体テストはrouteの呼出しを検査しない|src/app/api/auth/session/activity/route.ts:6; src/app/api/auth/session/activity/route-implementation.ts:23,26,28; tests/unit/auth-browser-boundary.test.ts:27: 静的照合
- CASE|tests/unit/awop-session-activity-route.test.ts|37|残す|CSRF欠落、外部Originまたはセッション欠落の要求で更新処理に進むと、意図しないセッション延長が起こり得る|src/app/api/auth/session/activity/route-implementation.ts:17,21,23,24,26; spec/requirements/09-interface-and-artifacts.md:111: 静的照合
- CASE|tests/unit/awop-session-activity-route.test.ts|48|残す|更新処理がnullを返す失効時やstore例外時にCookieを発行すると、失効状態や障害を成功と誤認させる。テストは無効化の理由そのものではなくrouteがnullと例外を安全に扱うことを検査する|src/app/api/auth/session/activity/route-implementation.ts:25,27,35; src/auth/application-session.ts:186,203: 静的照合
- CASE|tests/unit/awop-session-activity-route.test.ts|55|削除可|idle期限がabsolute期限を超えるモック戻り値は現行recordUserOperationが生成せず、Cookieの期限切り詰めは同じ入力条件で別テストが検査する|src/auth/application-session.ts:218; src/auth/session-cookie.ts:82; tests/unit/auth-browser-boundary.test.ts:27,29,42: 静的照合
- CASE|tests/unit/opaque-identifier.test.ts|6|残す|Runner等から渡るIDに空白・制御文字・区切りを許す、または既存の非ASCII IDを拒否する回帰は入力受理と識別に影響する|src/shared/opaque-identifier.ts:1,11; src/control-server/runner-transport/task-transport.ts:539,682: 静的照合
- CASE|tests/unit/opaque-identifier.test.ts|15|残す|ID長の境界やUTF-16長の扱いが変わると既存入力の受理・拒否が変わる。明示上限の呼出しも存在する|src/shared/opaque-identifier.ts:5,12; src/control-server/workflow/integration-confirmation-contract.ts:422; tests/unit/opaque-identifier.test.ts:16: 静的照合
- CASE|tests/unit/opaque-identifier.test.ts|24|残す|パス区切りを許す非空白値の利用先でopaque IDと同じ制約に変わると、現行値の受理が変わる。opaque IDのテストは区切りを逆に拒否する|src/shared/opaque-identifier.ts:5,12; src/control-server/workflow/blocker-recovery.ts:216; src/control-server/invite/invite-mail-boundary.ts:101; tests/unit/opaque-identifier.test.ts:6: 静的照合
- CASE|tests/unit/opaque-identifier.test.ts|31|残す|ASCII IDの文字集合または長さの回帰はRunner回答やRequest制御の現行入力の受理を変える。opaque IDは非ASCIIも許すため代替にならない|src/shared/opaque-identifier.ts:17; src/control-server/runner-transport/task-decision-answer.ts:46,131; src/control-server/request/request-plan-control.ts:158; tests/unit/opaque-identifier.test.ts:6: 静的照合
- CASE|tests/unit/persistence-rejection-signals.test.ts|18|統合後削除可|空オブジェクト自体はrouteが組み立てる入力ではないが、実際に到達可能な不正resubmissionがrepositoryで拒否された際の400変換と書き込み防止は必要。削除前に実route入力を使い、repository由来の拒否が400となりTransaction内の書き込みが起きないことを検査する|src/app/api/projects/[projectId]/human-gates/[humanGateId]/route-implementation.ts:277; src/control-server/persistence/human-gate-resubmission-repository.ts:510; src/app/api/projects/[projectId]/human-gates/route-serialization.ts:704,720: 静的照合
- CASE|tests/unit/persistence-rejection-signals.test.ts|31|削除可|空入力とtransactionを持たないclientで未使用の独立repository factoryを直接呼ぶケース。現行製品経路はcaller所有Transaction内の別関数を使うため、このテストは製品経路の拒否やrollbackを検証しない|src/control-server/persistence/map-change-set-apply-repository.ts:1576,1584,1597; src/control-server/persistence/task-impact-workflow-repository.ts:100,299: 静的照合

## Findings

- 報告（未検証）: Session activityの48行は失効・復元世代の実判定を直接検証しない。nullまたは例外を受けたrouteの振る舞いについての判定である。
- 報告（未検証）: CI起動テストは偽Dockerを用いる静的に確認できるテストであり、実際のDockerやDBの動作確認は行っていない。

## Follow-up

- なし
