# native-error-local-guards-boundary-audit-20261102 実行Summary

- Task: native-error-local-guards-boundary-audit-20261102
- Worker: slot-1
- Attempt: cdeedb47-43f2-44fa-8b97-51a6d85206aa
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T21:21:07.128Z

## 実行結果

15件すべての指定SHA256は一致した。各ガードのローカル参照は確認したが、生成メタデータと汎用分類を含む本番経路全体の追跡が未完了のため、安全な削除候補は確定していない。全件を未解決として扱う。

## 変更Path

- なし

## 検証

- インベントリと src 配下の対象ファイルのSHA256照合: 15件すべて一致。
- src と tests に対するガード名の参照検索: 実施済み。テスト実行は契約に従い行っていない。

## Findings

- 報告（未検証）: 共通事実: src/shared/error-family.ts は発行したネイティブErrorをWeakSetで識別し、指定されたnameを設定する。構造上のcode一致だけでは同じ識別にならない。
- 報告（未検証）: isPersonalRunnerSerializationError — 未解決。src/app/api/projects/[projectId]/settings/personal-runner-route-serialization.ts:131 は発行済みエラーを再送出し、それ以外を固定codeのエラーへ変換する。tests/unit/awop-09-19-c8-personal-runner-contract.test.ts:277 が識別を検証する。本番応答分類の追跡が必要。
- 報告（未検証）: isProjectSettingsSerializationError — 未解決。src/app/api/projects/[projectId]/settings/route-serialization.ts:469 は発行済みエラーを再送出し、それ以外を固定codeへ変換する。tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:340 が識別を検証する。本番応答分類の追跡が必要。
- 報告（未検証）: isGitHubOAuthAuthenticationError — 未解決。src/auth/github-oauth.ts:293 は既知の認証失敗を再送出し、他の例外を同じ固定codeの認証失敗に変換する。tests/unit/github-oauth.test.ts:196 が識別を検証する。認証境界での例外の識別、スタックおよび呼出元の扱いを確認する必要がある。
- 報告（未検証）: isGitHubOAuthConfigurationError — 未解決。src/auth/github-oauth.ts:129 はURL検証で発行した設定エラーを再送出し、URL構築などの他の例外を固定codeの設定エラーへ変換する。tests/unit/github-oauth.test.ts:218 が識別を検証する。起動時の分類と観測可能なエラー情報を確認する必要がある。
- 報告（未検証）: isAuthServerProviderConfigurationError — 未解決。src/auth/server-bootstrap.ts:1370 ほか9箇所で既知の設定エラーを再送出する。特に:1634ではそれ以外の例外についてproductionClientの有無でthrowとundefinedを分ける。tests/unit/auth-server-bootstrap.test.ts:296 が識別を検証する。起動時の失敗条件を維持する必要がある。
- 報告（未検証）: isBaselineDraftLifecycleError — 未解決。src/control-server/analysis/baseline-draft-lifecycle.ts:175 は既知エラーを再送出し、その後にrepositoryの3種のcodeを変換する。src/app/api/projects/[projectId]/baseline-drafts/route-shared.ts:633 はlifecycle codeで応答を分類する。コードの重複可能性と全呼出経路を確認する必要がある。
- 報告（未検証）: isAuditEventQueryError — 未解決。src/control-server/audit/audit-event-query.ts:823 は既知のcodeを保持し、他の例外をunavailableに変換する。tests/unit/audit-event-query.test.ts:114 などが識別とcodeを検証する。監査データの公開範囲と本番分類を追跡する必要がある。
- 報告（未検証）: isProjectAuthorizationError — 未解決。src/control-server/authorization/project-authorization.ts:533 は既知の不変条件違反を再送出し、他の例外を不変条件違反に変換する。tests/unit/project-authorization.test.ts:546 が識別を検証する。認可のfail-closed動作と本番呼出元を確認する必要がある。
- 報告（未検証）: isRolePermissionMutationError — 未解決。src/control-server/authorization/role-permission-mutation.ts:485、:540、:559 は既知エラーを保持し、他の例外を入力エラーまたは不変条件違反に変換する。codeと任意のfieldを生成する。認可と変更処理の各呼出元、および関連テストの追跡が必要。
- 報告（未検証）: isBackupCaptureError — 未解決。src/control-server/backup/backup-capture.ts:827、:938 は既知のcodeと任意のfieldを保持し、それ以外をunavailableに変換する。tests/unit/awop-10-03-c0-backup-generation.test.ts:196 および tests/load/backup-exclusion-measurement.test.ts:80 が識別を利用する。本番側の分類とバックアップ整合性の確認が必要。
- 報告（未検証）: isConflictReviewRunnerRecoveryError — 未解決。src/control-server/conflict/conflict-review-runner-recovery.ts:259 は既知エラーを再送出し、他の例外をinvalidに変換する。生成エラーはcodeを持つ。Runner bindingとrestore generationを含む本番呼出元およびテストの追跡が必要。
- 報告（未検証）: isConflictSnapshotReadError — 未解決。src/control-server/conflict/conflict-snapshot.ts:822、:835 は既知のcodeと任意のfieldを保持し、他の例外をread failedに変換する。:817ではRepeatableRead transactionを使用する。tests/integration/awop-07-01-conflict-snapshot-read.test.ts:409 が識別を検証する。本番分類とtransaction内外の差を確認する必要がある。
- 報告（未検証）: isSpecificationConflictGateRepositoryError — 未解決。src/control-server/gate/specification-conflict-gate-repository.ts:372 は既知エラーを保持し、PrismaのP2002/P2034をstate conflict、それ以外をstore unavailableに変換する。競合とtransactionの本番消費先およびテストの追跡が必要。
- 報告（未検証）: isInviteAcceptanceError — 未解決。src/control-server/invite/invite-acceptance.ts:386、:429、:457 は既知エラーを保持し、:575 はidentityとALREADY_MEMBER codeの両方で分岐する。src/app/api/invites/[token]/accept/route-implementation.ts:99 はcodeで応答を分類する。認可、競合、transaction、監査と情報秘匿の維持が必要。
- 報告（未検証）: isInviteLifecycleError — 未解決。src/control-server/invite/invite-lifecycle.ts:823、:872 は既知エラーを保持し、repositoryまたはtransactionの失敗を分類する。src/app/api/projects/[projectId]/invites/route-serialization.ts:222 はcodeで応答を分類し、tests/integration/awop-invite-production-composition.test.ts:209 は識別を検証する。招待情報の秘匿とtransactionの挙動を追跡する必要がある。
- 報告（未検証）: 上記は局所的に確認できた事実であり、各エラーのname、code、field、causeの全消費先や汎用分類器の完全な調査結果ではない。ガードの参照数だけを根拠とするメタデータ削除は推奨しない。

## Follow-up

- 各エラーの生成元からproduction composition、HTTP応答またはジョブ境界までを追跡し、name・code・field・causeの消費と対象テストを確定する。
- 対象の要件を読み、認可、秘匿、transaction、startupの制約を照合したうえで、各項目を必要または具体的な安全な簡素化候補に分類する。
