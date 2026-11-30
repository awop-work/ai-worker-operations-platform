# test-audit-runner-batch-040 実行Summary

- Task: test-audit-runner-batch-040
- Worker: slot-1
- Attempt: 9ae55194-34d0-4b26-a55a-478d71a6e057
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T19:33:35.235Z

## 実行結果

静的監査の結果、対象2ファイルは宣言15件、登録されるテストも15件。主分類はA 15、B 0、C 0、D 0、E 0、F 0、U 0。ループはテストの動的登録ではなく、各テスト内部の複数入力を検証する。分類は確認した実行経路と代替テストの範囲に基づくもので、全リポジトリの重複不存在を証明したものではない。

## 変更Path

- なし

## 検証

- 静的読取: 対象2ファイル、package.json、tsconfig.test.json、.github/workflows/ci.yml、関連要件と代替テスト: 完了。テスト実行・CI結果確認・Gitコマンド実行はしていない。

## Findings

- 報告（未検証）: 実行状況と価値は別軸であり重なり得る。package.json:15、package.json:21-23、tsconfig.test.json:7、.github/workflows/ci.yml:72-76から、コンパイルと先行CI手順が成功すれば両ファイルはunitテストとして実行対象になる。実際のCI結果や実行成功は未確認。Dを示すskipや到達不能条件は対象宣言に見当たらない。
- 報告（未検証）: 要件の根拠: specのrequirements/05-local-runner.md:40-44はApp経由のURL・Pairing Code登録、同:54、66はLaunchAgentと未登録時の動作、同:66-70は配布・復旧の境界を規定する。requirements/13-decisions.md:122はユーザー単位インストールと更新失敗時の保護を定める。
- 報告（未検証）: tests/unit/awop-05-10-r6-c3-runner-installation-cli.test.ts:39 — A: install accepts only one explicit distribution directory。正常なdistributionの解析と、未指定、空文字、前後空白、追加オプション、別オプションの5入力を拒否。公開CLI入力境界を検出。ループは1テスト内。
- 報告（未検証）: tests/unit/awop-05-10-r6-c3-runner-installation-cli.test.ts:56 — A: install prints only the successful lifecycle result and fails closed。正常結果の引数引渡し・1回呼出し・JSON・path非露出に加え、不正なupdated/AVAILABLE結果の失敗・出力抑制を検証。:171と失敗領域は重なるが入力および成功側の観測が異なる。
- 報告（未検証）: tests/unit/awop-05-10-r6-c3-runner-installation-cli.test.ts:103 — A: clean unregistered status exits normally without Keychain or network access。stateなしのstatusが正常終了し、登録・再認証・credential factoryを呼ばず、unregisteredのみを出力することを検証。
- 報告（未検証）: tests/unit/awop-05-10-r6-c3-runner-installation-cli.test.ts:138 — A: unregistered service startup reports it did not start。未登録サービスのfalse、コマンドの失敗、status/register/kickstart案内、特定のprivate path非露出を検証。ユーザーの復旧経路を対象とする。
- 報告（未検証）: tests/unit/awop-05-10-r6-c3-runner-installation-cli.test.ts:153 — A: service command masks unexpected startup errors and safely reports configuration errors。例外の非露出、無効providerの安全な診断、成功時の終了コードと無出力をまとめて検証。tests/unit/runner-local-control.test.ts:22は無効provider部分と重なるが、例外と成功は同じ代替テストでは検出しない。
- 報告（未検証）: tests/unit/awop-05-10-r6-c3-runner-installation-cli.test.ts:171 — A: install rejects each invalid lifecycle result field independently。基準結果に対するstatus=updated、version=invalid、previousVersion非null、availability=AVAILABLE、extra追加の5変更それぞれで失敗・stdoutなし・安全なstderrを検証。単一テスト内の反復で、:56の複合不正結果とは異なる。
- 報告（未検証）: tests/unit/awop-05-10-r6-c3-runner-installation-cli.test.ts:186 — A: startup exception handling does not inspect or expose unknown details。prototype取得時に例外を投げるProxyを投げ、trapが読まれず汎用診断のみ出ることを検証。例外処理自体が二次例外や情報露出を起こす故障を検出する。
- 報告（未検証）: tests/unit/awop-05-10-r7-app-onboarding.test.ts:27 — A: onboarding input requires a canonical HTTPS origin and only its two fields。末尾スラッシュ正規化と、HTTP、URL中の認証情報、path、追加runnerIdの4入力拒否を検証。Appから登録への入力・秘密情報境界。ループは1テスト内。
- 報告（未検証）: tests/unit/awop-05-10-r7-app-onboarding.test.ts:59 — A: a copied App can be wrapped as a distribution without external files。一時ディレクトリ上のAppを実際にstageし、外側manifest、App内manifest、実行ファイルのrealpathを検証。実ファイルシステムの包装保証であり、署名・notarization検証ではない。Eとする同一境界の十分な代替は確認できていない。
- 報告（未検証）: tests/unit/awop-05-10-r7-app-onboarding.test.ts:119 — A: a failed App registration does not start the service or expose input。登録例外に入力値が含まれる場合に、起動抑止、stderr非露出、型付き失敗コード、終了コードを検証。:161のHTTP 403とは障害の注入境界が異なる。
- 報告（未検証）: tests/unit/awop-05-10-r7-app-onboarding.test.ts:161 — A: real registration client handles local HTTP responses through App onboarding。fetchを注入した実clientを通し、success=false/trueの2反復でURL path・要求body、失敗時の保存/起動抑止、成功時のcredential/state保存とservice起動順、出力・失敗コードを検証。実ネットワークや実Keychainではない。
- 報告（未検証）: tests/unit/awop-05-10-r7-app-onboarding.test.ts:205 — A: the App failure writer emits only a stable status and typed code。App向け失敗JSONのstatus、code、改行を検証する出力契約。
- 報告（未検証）: tests/unit/awop-05-10-r7-app-onboarding.test.ts:214 — A: a registered App reports service startup failure with the App recovery action。登録後の起動例外で成功出力や詳細を出さず、登録1回と専用の復旧コードを検証。登録成功後の失敗という独立したユーザーフロー。
- 報告（未検証）: tests/unit/awop-05-10-r7-app-onboarding.test.ts:263 — A: the App start command reports a successful service restart。App開始操作でstartServiceを1回呼び、started JSON、成功コード、空stderrを検証。
- 報告（未検証）: tests/unit/awop-05-10-r7-app-onboarding.test.ts:281 — A: the App start command reports service startup failures safely。開始例外で失敗コード、空stdout、private detailを含まない再試行案内を検証。
- 報告（未検証）: 内側ループの展開はr6:39の無効argv 5件、r6:171の無効結果変更5件、r7:27の無効入力4件、r7:161のboolean 2件。いずれも登録ケース数を増やさない。各ループは先行反復のassert失敗時に後続反復を実行しない。
- 報告（未検証）: 基準commit ceec19caf5a86c11c8bd5c9709473338aa5586aeに対し、提供された開始時git情報のHEAD短縮値はceec19cで整合する。現時点の完全なHEAD・差分は独立確認していないため、途中変更がなかったことまでは断定しない。

## Follow-up

- なし
