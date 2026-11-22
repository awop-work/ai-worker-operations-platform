# test-audit-control-plane-batch-049 実行Summary

- Task: test-audit-control-plane-batch-049
- Worker: slot-2
- Attempt: 3c9d7a22-f470-4fc9-bd1b-023d16cd6c53
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:39:46.680Z

## 実行結果

静的監査: 2ファイルにtest宣言14件、登録されるテスト14件。primary分類はA 13、U 1、B/C/D/E/F各0。ループはテスト登録ではなく、各テスト内の反復アサーション。実行状況と検出価値は別軸であり、通常CIではDB統合が無効でも、PRのcritical database gateでは両ファイルが対象となる。実行やファイル変更はしていない。

## 変更Path

- なし

## 検証

- 静的閲覧のみ: 対象2ファイル、package.json、CI workflow、DB gate action、関連requirements: 14宣言とCI条件を確認。テスト・コマンド実行なし。

## Findings

- 報告（未検証）: 根拠と範囲: requirements/05-local-runner.md:46-48,58,70はRunner認証・停止・自己解除・履歴保持・再試行を規定し、requirements/02-project-access.md:119-121はProject離脱時の権限失効と他Project維持を規定する。以下のAは記載した実DB境界で重要な挙動を検出するとの判断であり、リポジトリ全体で数学的な唯一性を証明したものではない。既存監査分類は参照していない。
- 報告（未検証）: CI: package.json:43-45,52の通常checkはregular runnerを使用し、.github/workflows/ci.yml:33-39はRUN_DATABASE_INTEGRATION=0を指定する。一方PR時の同workflow:41-44,65-80は両ファイルをcritical gateに明示し、.github/actions/run-database-gate/action.yml:31-35,70-88はRUN_DATABASE_INTEGRATION=1で実行・TAP検証する。DB条件はsetup-database-integration/action.yml:90-144で確認される。手動workflow_dispatchではこのPR専用gateは実行されない。これは静的な設定確認で、実際のCI成功や実行履歴は未確認。実行条件とA–Fの価値分類は重なり得るため、通常checkでskipされる事実だけではDとしない。
- 報告（未検証）: tests/integration/runner-repository-setup.test.ts:83 — A: catalogに未接続実行可能ProjectとRepositoryが表示され、初回AUTHORIZEの公開応答・Ownerとbinding状態、再送時の応答/DB不変、RunnerのPAUSED維持を実DB経由で検出。
- 報告（未検証）: tests/integration/runner-repository-setup.test.ts:105 — A: VIEWER、欠落Project、別Owner、他Project Repository、Runner ID不一致、脱退、無効Repository、期限切れ/失効credentialで403/404/401とbinding不作成を検出。複数境界を1宣言で扱い、bindingの空検証はtargetとactiveについて行う。
- 報告（未検証）: tests/integration/runner-repository-setup.test.ts:129 — A: repository binding作成故障の注入後にproject/repository両bindingが空であることを確認し、その後の並行AUTHORIZEで成功または競合、各1件、再試行の不変を検出する。
- 報告（未検証）: tests/integration/runner-repository-setup.test.ts:143 — A: Runner削除とAUTHORIZEの並走で削除成功、以後401、残存bindingがすべてREVOKEDであることを検出。競合のスケジューリングは強制していない。
- 報告（未検証）: tests/integration/runner-repository-setup.test.ts:153 — A: membership更新をtransaction内で保持しつつAUTHORIZEを開始し、離脱処理後の403/409、再試行403、binding不作成を確認。固定された完全な競合順序の網羅ではない。
- 報告（未検証）: tests/integration/runner-repository-setup.test.ts:175 — A: 明示的な再AUTHORIZEで失効済み両edgeを復帰し、ID保持、状態とversion更新を実DBで確認する。
- 報告（未検証）: tests/integration/runner-repository-setup.test.ts:191 — U: credential検証後のsetupと失効を重ね、両操作完了後の再送401とDB不変を検証する。ただしsetupとrevokeの順序やsetup自体の応答・失効直後のbindingの安全性は断定できず、この並走特有の故障検出の独自性は不足する。通常の失効拒否は同ファイル:123-125にもあるが、同一の並走入力・状態の代替とまでは証明していないためBにはしない。
- 報告（未検証）: tests/integration/runner-repository-setup.test.ts:211 — A: TASK_READ_CONTEXTの未接続404、接続後のProject binding IDの応答、Repository bindingとの区別、読取によるDB不変、異なるProject/Runnerと脱退後の拒否を確認。
- 報告（未検証）: tests/integration/runner-self-revocation.test.ts:122 — A: 他Runner credential/IDと世代違いを拒否し、2並行解除の204、全edge失効、履歴件数保持、再試行の無変更、他Runnerの無変更と通常認証拒否を実DBで確認する。
- 報告（未検証）: tests/integration/runner-self-revocation.test.ts:151 — A: 1登録テスト内で4回反復: REVOKED、PREPARED、期限切れACTIVE、異なるOriginのACTIVE。各々解除401とsnapshot不変を確認する。各反復は独立登録ではなく、途中失敗時は後続が実行されない。
- 報告（未検証）: tests/integration/runner-self-revocation.test.ts:173 — A: 1登録テスト内で4回反復: 解除後のcredential ACTIVE、session OFFLINE、project binding ACTIVE、repository binding ALLOWEDをそれぞれ復活させ、再試行401と修復書込みなしを確認し、次の反復前にresetする。独立登録ではない。
- 報告（未検証）: tests/integration/runner-self-revocation.test.ts:193 — A: repositoryRunnerBinding.updateManyの注入失敗でHTTP 503と解除前snapshot全体へのrollbackを確認。末尾のverifyRequest呼出しには結果アサーションがなく、それ単独では認証可能性を検出できないが、snapshot比較と503の検出価値は残る。
- 報告（未検証）: tests/integration/runner-self-revocation.test.ts:203 — A: session接続と自己解除を並走させ、解除204、Runner/credential/session/bindingの失効と旧credential拒否を確認。全インターリーブを強制するテストではない。
- 報告（未検証）: tests/integration/runner-self-revocation.test.ts:218 — A: replacement credentialの準備後、rotation finalizeと自己解除を並走。旧credential解除が401ならreplacementで解除し、最終的な全edge失効とreplacementの通常認証拒否を確認する。競合結果は204/401を許容し、全スケジュールの網羅を意味しない。
- 報告（未検証）: 登録数補足: setupは8宣言/8登録、self-revocationは6宣言/6登録。testを動的登録するループやパラメータ配列は両ファイルにない。fixture内の2 Project生成、:136の2 response検査、および:151/:173の4条件反復は登録数を増やさない。
- 報告（未検証）: baseline: coordinator提示の926772ffe2e8b13644de942190671860012db6c7を基準とするが、独立したHEAD・差分確認は行っていない。提示された開始時git statusはclean、直近commitは926772fであり、後続変更を示す証拠は今回見ていない。

## Follow-up

- なし
