# test-audit-spec-batch-001 実行Summary

- Task: test-audit-spec-batch-001
- Worker: slot-3
- Attempt: 11d02e26-95a8-406e-ad22-fedb74b3afe3
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-11-19T14:29:43.130Z

## 実行結果

静的監査: 宣言5か所、ループ展開後8ケース。主分類 A=8、B=0、C=0、D=0、E=0、F=0、U=0。Aは確認範囲内の固有の検出価値に基づく維持判断であり、他リポジトリの全テストとの重複不存在を証明するものではない。実行状態とテスト価値は別軸であり、AでもCI未登録または条件付きskipになり得る。既存の監査分類は判断根拠に使用していない。

## 変更Path

- なし

## 検証

- 静的閲覧: 対象2ファイル、package.json、tsconfig、deployment workflows、関連要求・正式Ticket・runtime packaging test: 実施。テスト、ビルド、外部接続は指示に従い未実行。実行結果・CI成功は主張しない。

## Findings

- 報告（未検証）: scripts/acceptance/runner-self-revocation.test.ts:335 | Dedicated DB guard accepts only loopback awop_test targets | A | 受入ハーネス自身の安全境界。localhost上の専用DB受理、非loopbackと別DB名の拒否を直接検証し、誤接続によるfixture書込み・cleanupの危険を検出する。ガード本体は同:69-75、接続前呼出しは同:91-102。IPv6、非PostgreSQL等はガードに存在するがこの宣言では検証していない。
- 報告（未検証）: scripts/acceptance/runner-self-revocation.test.ts:342 | Runner uninstall connects to the real revocation handler and removes only fixture data | A | 実Runner shellと実Route・認証・削除処理、実DBの結合で終了値、server確認、対象Runner・credential・session・bindingの失効、失効credentialの通常認証拒否、別Runner不変、local state・versions・LaunchAgent削除、6種類の保護対象保持を検査する。requirements/05-local-runner.md:70、implementation-tasks/05-local-runner/tickets/AWOP-05-10-R44-uninstall-api-integration.md:14-16,32-36がこの結合の必要性を示す。LaunchAgentとcredential storeは模擬であり実Keychainや実ユーザーAppの検証ではない。配列のeveryは空配列で真となるため、各edgeの存在自体を独立に保証するassertではない。
- 報告（未検証）: scripts/acceptance/runner-self-revocation.test.ts:364 | Communication failure keeps local registration and can retry | A | 通信障害時に終了1、server AVAILABLE、pendingへの登録情報退避、通常登録の消去、payloadとcredentialの保持を検査し、通信回復後の終了0とREVOKEDを検査する。実際には元のregistration.json保持ではなくpendingへ移動する。requirements/05-local-runner.md:70 の失敗時保持・再試行を横断境界で検出。
- 報告（未検証）: scripts/acceptance/runner-self-revocation.test.ts:379 | Lost response and local credential deletion failure both retry safely | A | server確定後に応答紛失、次にcredential削除失敗、最後に成功という連続障害を検査する。各段階の終了値、server REVOKED、pendingとpayloadの保持、最終的なstate・versionsの削除、別Runner不変を確認する。requirements/05-local-runner.md:70 の応答紛失後再確認と復旧に対応。ただし2回目がread-onlyであることをDB更新履歴で直接assertしていない。
- 報告（未検証）: scripts/deployment/awop-runtime.test.ts:12 | staging web starts its own runtime and preserves legacy rollback | A | staging web serviceのExecStartを実シェルで実行し、release node選択とPATH、bundled node欠落・runtimeディレクトリ欠落の非ゼロ終了、markerもない旧releaseのhost node選択を確認。deployment/staging/systemd/awop-web.service:16 が対象。実systemdや実Nodeアプリ起動は検証しない。
- 報告（未検証）: scripts/deployment/awop-runtime.test.ts:12 | staging control-plane starts its own runtime and preserves legacy rollback | A | 同じ4状態をstaging control-plane serviceに対して別個に検証する。各unitのコマンドは独立に壊れ得るため環境・targetの単なる同名テストではない。
- 報告（未検証）: scripts/deployment/awop-runtime.test.ts:12 | production web starts its own runtime and preserves legacy rollback | A | 同じ4状態をproduction web serviceに対して検証する。旧releaseのrollback互換と壊れたbundled runtimeの無言fallback防止という運用契約を検出。
- 報告（未検証）: scripts/deployment/awop-runtime.test.ts:12 | production control-plane starts its own runtime and preserves legacy rollback | A | 同じ4状態をproduction control-plane serviceに対して検証する。scripts/deployment/awop-runtime.test.ts:10-12 の2×2ループが1宣言から4独立ケースを生成する。4ケースともlegacy時はstdoutのみ確認し、終了statusは直接assertしていない。
- 報告（未検証）: CI・実行条件: package.json:17 と tsconfig.deployment-tests.json:7 はdeploymentテストをcompileしてnode --testで実行する。.github/workflows/deploy-staging.yml:4-13,31-50 と .github/workflows/deploy-production.yml:4-13,31-50 は該当pathのPRまたは手動dispatchでvalidateを実行する。全PRで実行されるわけではなく、成功の実測証拠でもない。
- 報告（未検証）: CI・実行条件: tsconfig.acceptance.json:19 は受入ファイルをcompile対象に含めるが、package.jsonに受入test実行scriptはなく、確認した2 workflowにも当該受入テストの実行entryはない。scripts/acceptance/runner-self-revocation.test.ts:35,333-342 によりguard以外の3ケースは RUN_DATABASE_INTEGRATION=1 でなければskip、同:91-96 により有効時は専用DBと2 runtime rootが必要。guardは無条件だがファイル自体の起動が必要。CI未登録だけでは他の専用実行が不可能とはいえずDとは判定しない。
- 報告（未検証）: 比較: scripts/deployment/workflow-runtime-package.test.ts:26-27,87-105 はruntimeのpackaging・内容・衝突を検査するが、serviceの実行時runtime選択、欠落時fail-closed、旧releaseのhost fallbackを同じ入力・結果で検査しないためBの代替にはならない。Eに必要な同等の具体的unit代替と実境界保証も確認できない。
- 報告（未検証）: 基準commitは依頼提示の9ce6c95782272b3110f01dba66837512eb1d3738。実際のHEAD・対象差分は独立検証できておらず、後続変更の有無は未確定。

## Follow-up

- 厳密な全リポジトリ横断の重複判定または現在HEADの基準commitとの差分確認が必要なら、対象リポジトリと比較範囲を明示して追加調査する。
