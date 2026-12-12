# 付録B 操作別API一覧

[API設計書](./README.md) ｜ [詳細設計の目次](../README.md)

Web、Control Plane、Local Runnerが参照するProtocolのコミット `c0fc610e8af889464bf0ee57324ffeb65b0a00d8` で、[ブラウザ用67操作](https://github.com/awop-work/awop-protocol/blob/c0fc610e8af889464bf0ee57324ffeb65b0a00d8/openapi/browser.yaml)と[Runner用31操作](https://github.com/awop-work/awop-protocol/blob/c0fc610e8af889464bf0ee57324ffeb65b0a00d8/openapi/runner.yaml)から参照されるパスとメソッドを照合しました。両方に含まれる `issueRunnerPairingCode` を一度だけ掲載した全97操作です。稼働中のサーバーでの提供状況は別途確認が必要です。

## 操作の索引

- [認証と稼働確認（9操作）](#認証と稼働確認)
- [招待（8操作）](#招待)
- [プロジェクト管理（9操作）](#プロジェクト管理)
- [メンバーと権限（10操作）](#メンバーと権限)
- [構成マップ（7操作）](#構成マップ)
- [ダッシュボード（3操作）](#ダッシュボード)
- [依頼と契約（11操作）](#依頼と契約)
- [チケットと判断（9操作）](#チケットと判断)
- [登録と接続（9操作）](#登録と接続)
- [受領と実行（6操作）](#受領と実行)
- [相談と計画（7操作）](#相談と計画)
- [最終処理と中止（6操作）](#最終処理と中止)
- [初期解析（3操作）](#初期解析)

## 表の読み方

- 操作IDを検索すると、対応するメソッド、パス、認証条件、パラメーター、本文と応答が見つかります。各節にリンクした固定版のOpenAPIで、項目の制約やエラー本文を確認できます。
- 認証欄の + は併用、「または」は選択です。指定なしでも、登録コードなど操作固有の検証やサーバー側の認可が必要な場合があります。
- パス、ヘッダー、クエリなどのパラメーター名で末尾の ? は任意です。本文は主にJSONのスキーマ名を記載し、複数候補の定義は anyOf などで示します。詳細は各定義を参照してください。
- 応答欄は2xx・3xxのステータスと本文の型、エラー欄は定義されているその他のステータスです。204では本文を読みません。

## 認証と稼働確認

[定義 browser-auth.yaml](https://github.com/awop-work/awop-protocol/blob/c0fc610e8af889464bf0ee57324ffeb65b0a00d8/openapi/browser-auth.yaml) ｜ [索引へ](#操作の索引)

### completeGithubAuth

`GET /api/auth/github/callback`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| 指定なし | `state?`、`code?`、`error?`、`__awop_oauth_transaction` | なし | 303 | 401 |

### startGithubAuth

`GET /api/auth/github/start`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| 指定なし | なし | なし | 302 | 401 |

### logout

`POST /api/auth/logout`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `csrfCookie` | `Origin`、`X-CSRF-Token` | なし | 204 | 403、503 |

### getCurrentUser

`GET /api/auth/me`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | なし | なし | 200 `CurrentUserResponse` | 401、503 |

### removeRunnerRegistration

`DELETE /api/auth/me/runners/{runnerId}`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `runnerId`、`Origin`、`X-CSRF-Token` | なし | 204 | 401、403、404、503 |

### getRunnerAvailability

`GET /api/auth/me/runners/{runnerId}/availability`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `runnerId` | なし | 200 `WebAvailabilityResponse` | 400、401、403、404、409、503 |

### changeRunnerAvailability

`POST /api/auth/me/runners/{runnerId}/availability`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `runnerId`、`Origin`、`X-CSRF-Token` | `WebAvailabilityRequest` | 200 `WebAvailabilityResponse` | 400、401、403、404、409、503 |

### recordSessionActivity

`POST /api/auth/session/activity`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `Origin`、`X-CSRF-Token` | なし | 204 | 401、403、503 |

### getHttpHealth

`GET /api/health`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| 指定なし | なし | なし | 200 `HealthResponse` | 500 |


## 招待

[定義 browser-invites.yaml](https://github.com/awop-work/awop-protocol/blob/c0fc610e8af889464bf0ee57324ffeb65b0a00d8/openapi/browser-invites.yaml) ｜ [索引へ](#操作の索引)

### readInviteToken

`GET /api/invites/{token}`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| 指定なし | `token` | なし | 200 `TokenReadResponse` | 400、404、503 |

### acceptInvite

`POST /api/invites/{token}/accept`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `token`、`Origin`、`X-CSRF-Token` | `AcceptRequest` | 200 `AcceptedResponse` | 400、403、404、409、503 |

### sendInviteConfirmationCode

`POST /api/invites/{token}/confirmation-code`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `token`、`Origin`、`X-CSRF-Token` | `ConfirmationCodeRequest` | 200 `SentResponse` | 400、403、404、503 |

### declineInvite

`POST /api/invites/{token}/decline`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `token`、`Origin`、`X-CSRF-Token` | なし | 200 `DeclinedResponse` | 400、403、404、409、503 |

### listProjectInvites

`GET /api/projects/{projectId}/invites`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId` | なし | 200 `InviteListResponse` | 400、403、503 |

### issueProjectInvite

`POST /api/projects/{projectId}/invites`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `projectId`、`Origin`、`X-CSRF-Token` | `InviteIssueRequest` | 201 `InviteView` | 400、403、409、503 |

### readProjectInvite

`GET /api/projects/{projectId}/invites/{inviteId}`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId`、`inviteId` | なし | 200 `InviteAdminView` | 400、403、503 |

### revokeProjectInvite

`DELETE /api/projects/{projectId}/invites/{inviteId}`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `projectId`、`inviteId`、`Origin`、`X-CSRF-Token` | `InviteRevokeRequest` | 200 `InviteView` | 400、403、409、503 |


## プロジェクト管理

[定義 browser-project.yaml](https://github.com/awop-work/awop-protocol/blob/c0fc610e8af889464bf0ee57324ffeb65b0a00d8/openapi/browser-project.yaml) ｜ [索引へ](#操作の索引)

### listProjects

`GET /api/projects`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | なし | なし | 200 `ProjectListResponse` | 403、503 |

### createProject

`POST /api/projects`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `Origin`、`X-CSRF-Token` | `ProjectCreationRequest` | 201 `ProjectCreationResponse` | 400、401、403、503 |

### getProjectDeletionConfirmation

`GET /api/projects/{projectId}`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId` | なし | 200 `ProjectDeletionConfirmationSnapshot` | 400、403、503 |

### deleteProjectWithConfirmation

`DELETE /api/projects/{projectId}`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `projectId`、`Origin`、`X-CSRF-Token` | `ProjectDeletionRequest` | 200 `ProjectDeletionSucceeded` | 400、403、409、503 |

### readProjectSettings

`GET /api/projects/{projectId}/settings`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId` | なし | 200 `SettingsReadResponse` | 400、403、503 |

### registerProjectRepository

`POST /api/projects/{projectId}/settings`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `projectId`、`Origin`、`X-CSRF-Token` | `SettingsRegisterRepositoryRequest` | 201 `RepositoryRegistered` | 400、403、409、422、503 |

### changeProjectAutomationSetting

`PATCH /api/projects/{projectId}/settings`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `projectId`、`Origin`、`X-CSRF-Token` | `SettingsAutomationMutationRequest` | 200 `SettingsAutomationMutationResponse` | 400、403、409、503 |

### unregisterProjectRepository

`DELETE /api/projects/{projectId}/settings`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `projectId`、`Origin`、`X-CSRF-Token` | `SettingsUnregisterRepositoryRequest` | 200 `RepositoryUnregistered` | 400、403、404、409、503 |

### readPersonalProjectRunners

`GET /api/projects/{projectId}/settings/runners`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId` | なし | 200 `PersonalRunnerResponse` | 400、403、503 |


## メンバーと権限

[定義 browser-access.yaml](https://github.com/awop-work/awop-protocol/blob/c0fc610e8af889464bf0ee57324ffeb65b0a00d8/openapi/browser-access.yaml) ｜ [索引へ](#操作の索引)

### listProjectAuditEvents

`GET /api/projects/{projectId}/audit`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId`、`eventKind?`、`outcome?`、`actorKind?`、`actorId?`、`subjectKind?`、`subjectId?`、`taskId?`、`executionId?`、`operationId?`、`from?`、`to?`、`limit?` | なし | 200 `AuditList` | 400、403、503 |

### readProjectAuditEvent

`GET /api/projects/{projectId}/audit/{auditEventId}`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId`、`auditEventId` | なし | 200 `AuditEvent` | 400、403、404、503 |

### listProjectMembers

`GET /api/projects/{projectId}/members`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId` | なし | 200 `MemberListResponse` | 400、403、503 |

### removeProjectParticipant

`DELETE /api/projects/{projectId}/members`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `projectId`、`Origin`、`X-CSRF-Token` | `ParticipantRemovalRequest` | 200 `ParticipantRemovalSucceeded` | 400、403、409、503 |

### listProjectParticipantRemovalSnapshots

`GET /api/projects/{projectId}/members/removal-snapshots`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId` | なし | 200 `MemberRemovalSnapshots` | 400、403、503 |

### readProjectRepositoryRunnerBinding

`GET /api/projects/{projectId}/repository-runner-bindings`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId`、`repositoryId`、`runnerId` | なし | 200 `RepositoryRunnerBindingResponse` | 400、403、404、503 |

### mutateProjectRepositoryRunnerBinding

`POST /api/projects/{projectId}/repository-runner-bindings`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `projectId`、`Origin`、`X-CSRF-Token` | `RepositoryRunnerMutationRequest` | 200 `RepositoryRunnerBindingResponse` | 400、403、409、503 |

### readProjectRolePermission

`GET /api/projects/{projectId}/roles`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId`、`operationKey` | なし | 200 `PermissionReadResponse` | 400、403、503 |

### changeProjectRoleMembership

`PATCH /api/projects/{projectId}/roles`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `projectId`、`Origin`、`X-CSRF-Token` | `RoleMutationRequest` | 200 `anyOf` | 400、403、409、503 |

### listProjectAdditionalRoleAssignments

`GET /api/projects/{projectId}/roles/assignments`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId` | なし | 200 `RoleAssignmentsResponse` | 400、403、503 |


## 構成マップ

[定義 browser-map.yaml](https://github.com/awop-work/awop-protocol/blob/c0fc610e8af889464bf0ee57324ffeb65b0a00d8/openapi/browser-map.yaml) ｜ [索引へ](#操作の索引)

### readBaselineAnalysisSetup

`GET /api/projects/{projectId}/baseline-analysis`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId`、`repositoryId?`、`runnerId?`、`codeGraphRefresh?` | なし | 200 `ProjectAnalysisSetup` | 400、403、503 |

### startBaselineAnalysis

`POST /api/projects/{projectId}/baseline-analysis`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `projectId`、`Origin`、`X-CSRF-Token` | `InitialAnalysisInput` | 200 `InitialAnalysisResumableView`、202 `InitialAnalysisStartedView` | 400、403、409、503 |

### readBaselineDraftByQuery

`GET /api/projects/{projectId}/baseline-drafts`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId`、`draftId` | なし | 200 `BaselineDraftReadResponse` | 400、403、404、409、503 |

### readBaselineDraft

`GET /api/projects/{projectId}/baseline-drafts/{draftId}`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId`、`draftId` | なし | 200 `BaselineDraftReadResponse` | 400、403、404、409、503 |

### transitionBaselineDraft

`POST /api/projects/{projectId}/baseline-drafts/{draftId}`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `projectId`、`draftId`、`Origin`、`X-CSRF-Token` | `BaselineDraftActionRequest` | 200 `BaselineDraftMutationResult` | 400、403、404、409、503 |

### editBaselineDraft

`PATCH /api/projects/{projectId}/baseline-drafts/{draftId}`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `projectId`、`draftId`、`Origin`、`X-CSRF-Token` | `BaselineDraftEditRequest` | 200 `BaselineDraftMutationResult` | 400、403、404、409、503 |

### readProjectMap

`GET /api/projects/{projectId}/maps`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId`、`view?`、`repositoryId?` | なし | 200 `anyOf` | 400、403、503 |


## ダッシュボード

[定義 browser-dashboard.yaml](https://github.com/awop-work/awop-protocol/blob/c0fc610e8af889464bf0ee57324ffeb65b0a00d8/openapi/browser-dashboard.yaml) ｜ [索引へ](#操作の索引)

### getProjectDashboard

`GET /api/projects/{projectId}/dashboard`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId` | なし | 200 `ProjectDashboardView` | 400、404、503 |

### listHumanGates

`GET /api/projects/{projectId}/human-gates`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId` | なし | 200 `HumanGateList` | 400、403、404、503 |

### decideHumanGate

`POST /api/projects/{projectId}/human-gates/{humanGateId}`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `projectId`、`humanGateId`、`Origin`、`X-CSRF-Token` | `HumanGateOperationInput` | 200 `HumanGateOperationResponse` | 400、403、404、409、503 |


## 依頼と契約

[定義 browser-request.yaml](https://github.com/awop-work/awop-protocol/blob/c0fc610e8af889464bf0ee57324ffeb65b0a00d8/openapi/browser-request.yaml) ｜ [索引へ](#操作の索引)

### listProjectRequests

`GET /api/projects/{projectId}/requests`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId` | なし | 200 `RequestListResponse` | 400、403、404、503 |

### createProjectRequest

`POST /api/projects/{projectId}/requests`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `projectId`、`Origin`、`X-CSRF-Token`、`Idempotency-Key?` | `RequestCreateBody` | 201 `RequestRecord` | 400、403、404、409、503 |

### readProjectRequest

`GET /api/projects/{projectId}/requests/{requestId}`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId`、`requestId` | なし | 200 `RequestDetail` | 400、404、503 |

### transitionProjectRequest

`PATCH /api/projects/{projectId}/requests/{requestId}`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `projectId`、`requestId`、`Origin`、`X-CSRF-Token` | `RequestTransitionMutation` | 200 `RequestRecord` | 400、403、404、409、503 |

### withdrawProjectRequest

`DELETE /api/projects/{projectId}/requests/{requestId}`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `projectId`、`requestId`、`Origin`、`X-CSRF-Token` | `RequestVersionMutation` | 200 `RequestRecord` | 400、403、404、409、503 |

### approveProjectRequestContract

`POST /api/projects/{projectId}/requests/{requestId}/approval`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `projectId`、`requestId`、`Origin`、`X-CSRF-Token`、`Idempotency-Key?` | `RequestApprovalMutation` | 200 `RequestApprovalResponse` | 400、403、404、409、503 |

### readRequestConversation

`GET /api/projects/{projectId}/requests/{requestId}/conversation`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId`、`requestId` | なし | 200 `RequestConversationReadResponse` | 400、404、503 |

### writeRequestConversationMessage

`POST /api/projects/{projectId}/requests/{requestId}/conversation`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `projectId`、`requestId`、`Origin`、`X-CSRF-Token`、`Idempotency-Key?` | `RequestConversationMutation` | 200 `RequestConversationWriteResponse`、201 `RequestConversationWriteResponse` | 400、403、404、409、503 |

### getRequestImpactAnalysis

`GET /api/projects/{projectId}/requests/{requestId}/impact-analysis`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId`、`requestId`、`contractVersionId` | なし | 200 `BrowserImpactAnalysisResponse` | 400、404、409、503 |

### readRequestTaskPlan

`GET /api/projects/{projectId}/requests/{requestId}/plan`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId`、`requestId` | なし | 200 `RequestTaskPlanRead` | 400、403、404、503 |

### requestTaskPlanRevision

`POST /api/projects/{projectId}/requests/{requestId}/plan/review`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `projectId`、`requestId`、`Origin`、`X-CSRF-Token`、`Idempotency-Key?` | `RequestPlanReviewMutation` | 200 `RequestTaskPlanReview` | 400、403、404、409、503 |


## チケットと判断

[定義 browser-task.yaml](https://github.com/awop-work/awop-protocol/blob/c0fc610e8af889464bf0ee57324ffeb65b0a00d8/openapi/browser-task.yaml) ｜ [索引へ](#操作の索引)

### getProjectTask

`GET /api/projects/{projectId}/tasks/{taskId}`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId`、`taskId` | なし | 200 `TaskView` | 400、404、503 |

### getTaskAssignment

`GET /api/projects/{projectId}/tasks/{taskId}/assignment`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId`、`taskId` | なし | 200 `TaskAssignmentView` | 400、403、404、409、503 |

### changeTaskAssignment

`POST /api/projects/{projectId}/tasks/{taskId}/assignment`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `projectId`、`taskId`、`Origin`、`X-CSRF-Token` | `TaskAssignmentChange` | 200 `TaskAssignmentView` | 400、403、404、409、503 |

### getTaskComments

`GET /api/projects/{projectId}/tasks/{taskId}/comments`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId`、`taskId` | なし | 200 `TaskCommentList` | 400、404、503 |

### createTaskComment

`POST /api/projects/{projectId}/tasks/{taskId}/comments`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `projectId`、`taskId`、`Origin`、`X-CSRF-Token` | `TaskCommentCreate` | 201 `TaskComment` | 400、403、404、503 |

### getProjectTaskFinalizer

`GET /api/projects/{projectId}/tasks/{taskId}/finalizer`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId`、`taskId` | なし | 200 `BrowserFinalizerView` | 400、403、404、409、503 |

### operateProjectTaskFinalizer

`POST /api/projects/{projectId}/tasks/{taskId}/finalizer`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `projectId`、`taskId`、`Origin`、`X-CSRF-Token` | `BrowserFinalizerMutation` | 200 `anyOf` | 400、403、404、409、503 |

### readTaskIntegrationConfirmation

`GET /api/projects/{projectId}/tasks/{taskId}/integration-confirmation`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession` | `projectId`、`taskId` | なし | 200 `IntegrationConfirmationReadResponse` | 400、403、404、409、422、503 |

### confirmTaskIntegration

`POST /api/projects/{projectId}/tasks/{taskId}/integration-confirmation`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `applicationSession+csrfCookie` | `projectId`、`taskId`、`Origin`、`X-CSRF-Token` | `IntegrationConfirmationMutation` | 200 `IntegrationConfirmationMutationResponse` | 400、403、404、409、422、503 |


## 登録と接続

[定義 runner-session.yaml](https://github.com/awop-work/awop-protocol/blob/c0fc610e8af889464bf0ee57324ffeb65b0a00d8/openapi/runner-session.yaml) ｜ [索引へ](#操作の索引)

### issueRunnerPairingCode

`POST /api/runner/v1/pairing-codes`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `browserSession+csrfCookie` | `Origin`、`X-CSRF-Token` | `IssueRequest` | 201 `IssueResponse` | 400、401、403、503 |

### updateRunnerAvailability

`POST /api/runner/v1/availability`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | なし | `DeviceRequest` | 200 `Response` | 400、401、403、404、409、503 |

### manageRunnerCredential

`POST /api/runner/v1/credentials`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| 指定なし または `runnerBearer` | `X-AWOP-Replacement-Credential?` | `Request` | 200 `Response` | 401、503 |

### reauthenticateRunner

`POST /api/runner/v1/reauthenticate`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| 指定なし | なし | `PairingClientRequest` | 200 `RegistrationCredential` | 401、503 |

### issueRunnerReauthenticationCode

`POST /api/runner/v1/reauthentication-codes`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `browserSession+csrfCookie` | `Origin`、`X-CSRF-Token` | `ReauthenticationCodeRequest` | 201 `ReauthenticationCodeResponse` | 401、403、503 |

### registerRunner

`POST /api/runner/v1/register`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| 指定なし | なし | `PairingClientRequest` | 200 `RegistrationCredential` | 401、409、503 |

### manageRunnerRepositoryBinding

`POST /api/runner/v1/repository-bindings`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | なし | `RepositorySetupRequest` | 200 `RepositorySetupResponse` | 400、401、403、404、409、503 |

### connectRunnerSession

`POST /api/runner/v1/session/connect`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | なし | `ConnectRequest` | 200 `ProducedConnectResponse` | 401、503 |

### unregisterRunner

`POST /api/runner/v1/unregister`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | `Origin?` | `UnregisterRequest` | 204 | 400、401、503 |


## 受領と実行

[定義 runner-task.yaml](https://github.com/awop-work/awop-protocol/blob/c0fc610e8af889464bf0ee57324ffeb65b0a00d8/openapi/runner-task.yaml) ｜ [索引へ](#操作の索引)

### claimRunnerTaskCommand

`POST /api/runner/v1/commands/claim`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | なし | `ClaimRequest` | 200 `ClaimResponse` | 400、401、409、503 |

### receiveRunnerTaskMessage

`POST /api/runner/v1/messages`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | なし | `IngressMessage` | 204 | 400、401、409、503 |

### claimRunnerCliTask

`POST /api/runner/v1/tasks/claim`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | なし | `RunnerCliTaskRequest` | 200 `RunnerCliTaskResult` | 400、401、503 |

### answerRunnerCliTaskDecision

`POST /api/runner/v1/tasks/decision`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | なし | `RunnerCliTaskDecisionAnswerRequest` | 200 `RunnerCliTaskDecisionAnswerResult` | 400、401、503 |

### checkRunnerTaskLease

`POST /api/runner/v1/tasks/lease-check`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | なし | `Request` | 200 `Proof` | 400、401、409、503 |

### readRunnerCliTask

`POST /api/runner/v1/tasks/read`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | なし | `RunnerCliTaskReadRequest` | 200 `RunnerCliTaskReadResult` | 400、401、503 |


## 相談と計画

[定義 runner-conversation.yaml](https://github.com/awop-work/awop-protocol/blob/c0fc610e8af889464bf0ee57324ffeb65b0a00d8/openapi/runner-conversation.yaml) ｜ [索引へ](#操作の索引)

### decideRunnerCliConversationApproval

`POST /api/runner/v1/conversation/approval`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | なし | `CliApprovalRequest` | 200 `CliApprovalResponse` | 400、401、409、503 |

### claimRunnerConversation

`POST /api/runner/v1/conversation/claim`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | なし | `ClaimRequest` | 200 `ClaimResponse` | 400、401、409、503 |

### readRunnerCliConversationContext

`POST /api/runner/v1/conversation/context`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | なし | `CliContextRequest` | 200 `CliContextResponse` | 400、401、409、503 |

### deliverRunnerConversation

`POST /api/runner/v1/conversation/delivery`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | なし | `RunnerConversationResultDelivery` | 200 `RunnerConversationDeliveryResponse` | 400、401、409、503 |

### acceptRunnerConversationResult

`POST /api/runner/v1/conversation/results`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | なし | `RunnerConversationResultDelivery` | 200 `RunnerConversationDeliveryResponse` | 400、401、409、503 |

### sendRunnerCliConversationMessage

`POST /api/runner/v1/conversation/send`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | `result?` | `RunnerConversationCommandDelivery` | 200 `anyOf` | 400、401、409、503 |

### startRunnerCliConversation

`POST /api/runner/v1/conversation/start`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | なし | `CliStartRequest` | 200 `CliStartResponse` | 400、401、409、503 |


## 最終処理と中止

[定義 runner-finalizer.yaml](https://github.com/awop-work/awop-protocol/blob/c0fc610e8af889464bf0ee57324ffeb65b0a00d8/openapi/runner-finalizer.yaml) ｜ [索引へ](#操作の索引)

### runAcceptedVerificationFinalizer

`POST /api/runner/v1/finalizer`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | なし | `AutomaticRequest` | 200 `AutomaticResponse` | 400、401、403、409、503 |

### claimRunnerFinalizer

`POST /api/runner/v1/finalizer/claim`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | なし | `RunnerFinalizerClaimRequest` | 200 `RunnerFinalizerClaimResponse` | 400、401、503 |

### deliverRunnerFinalizer

`POST /api/runner/v1/finalizer/delivery`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | なし | `RunnerFinalizerDeliveryRequest` | 200 `RunnerFinalizerDeliveryResponse` | 400、401、503 |

### claimRunnerRemoteCancel

`POST /api/runner/v1/remote-cancel/claim`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | なし | `RemoteCancelClaimRequest` | 200 `RemoteCancelClaimResponse` | 401、503 |

### confirmRunnerRemoteRevertIntegration

`POST /api/runner/v1/remote-cancel/post-revert-confirmations`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | なし | `RemoteCancelPostRevertConfirmationRequest` | 204 | 400、401、503 |

### acceptRunnerRemoteCancelResult

`POST /api/runner/v1/remote-cancel/results`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | なし | `RemoteCancelResult` | 204 | 401、409、503 |


## 初期解析

[定義 runner-analysis.yaml](https://github.com/awop-work/awop-protocol/blob/c0fc610e8af889464bf0ee57324ffeb65b0a00d8/openapi/runner-analysis.yaml) ｜ [索引へ](#操作の索引)

### claimRunnerInitialAnalysis

`POST /api/runner/v1/initial-analysis/claim`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | なし | `ClaimRequest` | 200 `ClaimResponse` | 400、401、503 |

### sendRunnerInitialAnalysisMessage

`POST /api/runner/v1/initial-analysis/messages`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | なし | `IncomingMessage` | 204 | 400、401、409、503 |

### reportRunnerInitialAnalysisProgress

`POST /api/runner/v1/initial-analysis/progress`

| 認証 | パラメーター | 要求本文 | 応答 | エラー |
| --- | --- | --- | --- | --- |
| `runnerBearer` | なし | `ProgressReport` | 204 | 400、401、409、503 |
