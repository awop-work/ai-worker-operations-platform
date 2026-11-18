# runner-cli-task-failure-review-20261103 実行Summary

- Task: runner-cli-task-failure-review-20261103
- Worker: slot-1
- Attempt: 4da8b6ff-d2b6-4b36-bbb7-3dfedd6cd86d
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-02T15:13:24.372Z

## 実行結果

Runner CLI Task HTTP の例外生成・消費経路を調査した。ファクトリー除去は、HTTP 成否を Protocol の業務結果とは別の明示的な結果型にし、CLI・Coordinator・Bridge・テスト fixture の境界を同時に更新する方針が適切。

## 変更Path

- なし

## 検証

- 読み取り専用の rg、nl、ファイル閲覧: 指定された Runner、Protocol、要件の範囲を調査。テストやプロセス起動は実行していない。

## Findings

- 報告（未検証）: 観測: src/runtime/cli-task-transport.ts:47 で6種類の固定コードを定義し、同:88 のファクトリーと同:97 の判定関数を使う。生成・判定は同ファイル内に集中し、parseSession、registration、credential、post、session connect、request/result parse、最終 fencing を通る。設定不正の TypeError は別経路である。
- 報告（未検証）: 観測: HTTP 401/403 は AUTHENTICATION_REQUIRED、409 は STALE_SESSION、408/425/429 を除くその他の4xxは REJECTED、それ以外は UNAVAILABLE。登録・credential 取得不良は CREDENTIAL_UNAVAILABLE、不正な入力・JSON・応答・対応関係は INVALID_RESPONSE、接続や登録の変化は STALE_SESSION となる（src/runtime/cli-task-transport.ts:237、:291、:321、:384、:415）。これら6分類と、HTTP成功時の Protocol 上の REJECTED および reasonCode は区別する必要がある。
- 報告（未検証）: 観測: production 消費先は src/runtime/cli.ts:869 の read、:912 の claim と共通 safeError、src/runtime/main.ts:1103 の client 構築・失敗遅延と :1197 の成功 claim の bind/persist、src/runtime/cli-task-coordinator.ts:862 の answer と journal 更新、src/runtime/remote-cancel-production-host.ts:2064 の watch と :2072 の binding 解決、src/runtime/runner-cli-bridge.ts:129 の既定値解決と安全な失敗応答。production 側に HTTP エラー型の直接判定はなく、これらは例外や成功値を消費する。
- 報告（未検証）: 観測: 直接型判定する fixture／テストは tests/unit/awop-09-22-c2-runner-cli-claim.test.ts:313、:345、tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts:384、tests/unit/awop-09-22-c5-d3/task-decision-answer.test.ts:400、tests/integration/parent-cli-task-gate/parent-cli-runner-http.ts:490、tests/integration/parent-cli-task-gate/parent-cli-production-entry.ts:255、:750。後者2つの診断は安全なコードを出力し、production-entry は認証拒否を特定している。型のみ使用する integration fixture にも呼び出し型変更の影響がある。
- 報告（未検証）: 提案: 各操作を Promise<{ok:true,value:T}|{ok:false,code:RunnerCliTaskHttpErrorCode}> とし、内部の registration、credential、post、session、parser 境界でも同様に明示的に分岐する。外部 parser・fetch・store が投げた値は発生元の狭い catch で固定コードへ変換し、例外メッセージの照合や任意の Error.code の信頼を行わない。構築時の設定不正と fetch 不在も呼び出し側で明示処理し、main の遅延失敗、CLI の安全な失敗表示、Coordinator の DECISION_ANSWER_FAILED、Bridge の固定失敗を維持する。
- 報告（未検証）: 提案: Protocol の REJECTED は {ok:true,value:...} 内の業務結果として保持する。claim 成功以外では bind/persist せず、answer の transport 失敗や業務拒否では answered にしない。claim/read/answer と resolveProjectBinding は結果 parse 後の registration・live session 再確認を維持し、answer の送信前 identity 検査も維持する（src/runtime/cli-task-transport.ts:671、:693、:706、:727、src/runtime/cli-task-coordinator.ts:865）。Protocol の request 対応検査は runner-api/runner-cli-task-contract.ts:1228 と runner-api/task-decision-answer.ts:442 にある。
- 報告（未検証）: 提案: 既存の claim unit :238、:294、:319、:354、read unit :251、:283、:318、:360、:390、decision-answer unit :168、:206、:240、:323、:406 を結果型に更新する。加えて6分類の status・credential・parse・timeout を表形式で検証し、live session／registration が送信前後に変化した場合の失敗、応答 identity 不一致、秘密値・response body を含まない出力を確認する。明示操作ごとの task request は1回、live session 切断後は再試行なし、one-shot は connect 1回と task request 1回を保つ。
- 報告（未検証）: 提案: tests/integration/awop-09-22-c2-runner-cli-claim.test.ts:81、同 task-read integration、parent-cli-task-gate の runner HTTP／production-entry fixture で、認証拒否と Protocol 拒否の区別、request 数、CLI の安全な出力、decision journal と Coordinator の副作用を確認する。requirements/05-local-runner.md:48、:141、:153 および requirements/04-workflow.md:98、:116 が認証・最新権限・Task 引継ぎ・判断待ちの根拠である。
- 報告（未検証）: 未確認: 指定範囲外の CI 設定は読んでいないため、列挙した integration が通常 CI で実行されるかは不明。Control Plane の HTTP 実装と実環境での認証・通信も対象外であり、統合境界の実行結果は確認していない。

## Follow-up

- なし
