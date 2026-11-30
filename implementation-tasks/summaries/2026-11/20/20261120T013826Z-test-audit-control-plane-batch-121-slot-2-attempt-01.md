# test-audit-control-plane-batch-121 実行Summary

- Task: test-audit-control-plane-batch-121
- Worker: slot-2
- Attempt: 6ec40155-2697-466a-8125-217d9575f6d5
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:38:26.884Z

## 実行結果

独立した静的監査。対象は宣言17件、Node testの実行時ケースも17件。ループはすべてケースの登録ではなくケース内部の反復。一次分類はA=14、U=3、B=C=D=E=F=0。Aは確認した範囲で固有の重要な検出を持つ暫定保持判断であり、全リポジトリの完全な重複不存在の証明ではない。テストは実行していない。

## 変更Path

- なし

## 検証

- 静的読取: 対象2ファイル、package.json、tsconfig.control-plane-tests.json、.github/workflows/ci.yml、compiled test runnerおよび関連要件・Ticket: 17件のtest宣言と内部反復を確認。テスト実行・CI結果確認は依頼の禁止条件により未実施。

## Findings

- 報告（未検証）: 実行経路: .github/workflows/ci.yml:18-39 のPR・手動実行のcheckが npm run check を呼ぶ。package.json:51-53 と tsconfig.control-plane-tests.json:69 により両ファイルがコンパイル対象。scripts/quality/run-compiled-tests.ts:44-60,71-85,98-125 が .test.js を探索・実行する。scripts/quality/database-gate-test-paths.ts:11-13,126-151 の除外対象は integration のみで、両unitは除外されない。ビルド成功等を前提にCI実行対象であり、実際のCI成功は未検証。実行状態と検出価値は独立して重なり得るため、実行対象であること自体をAの根拠としない。
- 報告（未検証）: 要件根拠: specの requirements/08-maps.md:132-146 はAdmin開始・確定、限定Runner権限、Draft提出を規定。specの implementation-tasks/08-maps/tickets/AWOP-08-04-C0-version0-initial-analysis.md:24-35 および AWOP-08-04-C1-draft-baseline-lifecycle.md:23-38 は開始・権限・履歴・stale拒否を規定。
- 報告（未検証）: tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts:216 — A: Draft lifecycle authorizes each operation and keeps confirmation Admin-only。save/edit/submit/confirmの成功、CONFIRMED、binding ID伝達と操作別認可を検出。fake repositoryなのでDB上の状態遷移や永続性の証明ではない。
- 報告（未検証）: tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts:236 — A: lifecycle maps repository conflicts and rethrows unknown errors。unknown Error、codeを偽装したError、発行済み未知エラーの再throwと、3種の偽造objectの再throwおよび真正なversion/state/analyst conflictの各lifecycle code変換を検出。ループ反復は個別登録されない。
- 報告（未検証）: tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts:278 — A: Viewer can read Draft and history through PROJECT_VIEW。ViewerにDraftと履歴を返し、両操作をPROJECT_VIEWとして認可する境界を検出。
- 報告（未検証）: tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts:299 — A: Member confirmation and Viewer mutations are rejected before persistence。Member confirmとViewer save/edit/submit/confirmの拒否、および全操作でrepository未到達を検出。
- 報告（未検証）: tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts:314 — A: missing lifecycle Audit input is rejected before persistence。saveでAudit欠落時のinvalidとrepository未到達を検出。tests/baseline-analysis-api/baseline-draft-lifecycle.test.ts:110は別ProjectのAuditを検査するもので、同一入力境界の代替ではない。
- 報告（未検証）: tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts:323 — U: lifecycle rejects legacy display-only and unknown Baseline content。legacy displayNameのみとunknownField追加をsaveに渡し、両invalidと永続化未到達を検出。parser単体の別テストは存在するが、同じlifecycle境界・両入力・副作用の代替は確認できず、互換性や独自性を断定しない。
- 報告（未検証）: tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts:202 — A: initial analysis rejects a different binding returned after the authorized identity changes。issue中にrepositoryRunnerBindingIdを差し替えたbindingを返しDENIED・委任なしを検出。
- 報告（未検証）: tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts:224 — A: a claimed retry safe stop cannot revoke the first accepted delivery。初回ACCEPTED後にretry SAFE_STOPとなる順序でSTARTED/DENIED、ACCEPTED維持、invalidateなしを検出。永続DB競合を実証するものではない。
- 報告（未検証）: tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts:255 — A: persistent retries cannot revoke a claim after another attempt starts or completes。1ケース内部でcompleteBeforeStop=false/trueを反復し、別attemptの開始中または完了後の古いSAFE_STOPがREVOKEDを生まず最終ACCEPTEDとなること、同一delegationを2回渡すことを検出。永続層はfakeであり実DBでの競合保証ではない。
- 報告（未検証）: tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts:307 — A: unknown delivery and completion failure retry the same binding identities。failure=unknown/completeの2反復で初回失敗後の再試行成功、ACCEPTEDと同一delegationの再利用を検出。
- 報告（未検証）: tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts:335 — A: delegates through one server-owned binding with its fixed snapshot。STARTED返却内容、issue引数、委任1回とidentity・snapshot・権限の正確な伝達を検出。
- 報告（未検証）: tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts:386 — A: rejects Runner A authorization with a Runner B input without delegation。異なるRunnerの認可をDENIED、委任なしとして検出。
- 報告（未検証）: tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts:396 — A: rejects a missing or mismatched binding without delegation。binding=undefined、repository-b、task-b、CLAIMEDの4反復でDENIEDと委任なしを検出。各反復は独立testではない。
- 報告（未検証）: tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts:422 — U: rejects inconsistent snapshots, invalid times, versions and status without delegation。map versionのみ、digestのみ、issuedAt=expiresAt、invalid createdAt、version=-1、version=1.5、status=UNKNOWN、capabilities=[]の8反復すべてでDENIED・委任なしを検出。重要な境界だが他guard検査との完全な同一故障検出の比較が不足。
- 報告（未検証）: tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts:442 — A: keeps Project Admin and read-only capability boundaries in the positive path。開始時のPROJECT_SETTINGS_MANAGE認可入力、委任capabilitiesの厳密な2要素を検出。'TASK_EXECUTE' in delegation等の個別assertionは配列中の値の不在を直接検査しないが、capabilitiesのdeepEqualが配列の余分な権限を検出する。
- 報告（未検証）: tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts:465 — A: start revalidates readiness after authorization and before issuing a binding。canStart=false時のDENIED、readiness入力、issue/委任なしを検出。fakeへの入力検査であり実サービスの認可失効競合全体を証明しない。
- 報告（未検証）: tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts:478 — U: readiness revalidation preserves an explicitly supplied code-graph refresh flag。false/trueの2反復でreadiness入力へ値が伝達されることを検出。tests/unit/project-analysis-setup.test.ts:266-270,285-301は別のsetup/route境界であり同一の代替とは断定できない。
- 報告（未検証）: 動的登録は0件。ケース内部のパラメータは上記のほか、lifecycle:236のunknown・forged Error、およびversion/state/analyst conflictとその偽造object。lifecycle:323の2入力も1ケース内の連続assertion。途中assertion失敗時は以降の反復が実行されない。
- 報告（未検証）: 基準は指定された926772ffe2e8b13644de942190671860012db6c7。提示された会話開始時git statusは短縮HEAD 926772fを示すが、現在のHEADや作業ツリーをコマンドで独立確認していない。後続変更の証拠は今回の静的調査では見つかっていない。

## Follow-up

- なし
