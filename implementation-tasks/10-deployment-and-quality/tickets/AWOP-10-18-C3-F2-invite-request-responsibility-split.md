# AWOP-10-18-C3-F2: Invite／Request責務分割

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 親チケット：AWOP-10-18
- 対応要件：なし（Repository保守性改善）
- 依存：AWOP-10-18-C3

## 目的

C3監査で分割候補と判定したInvite、Confirmation、Runner Binding、Request、Routeの大規模Moduleを、Route glue、入力解析、認可、Transaction mappingに沿って最小限分割する。既存の認証・認可、Project Scope、Persistence、公開APIの契約と挙動は変更しない。

## Write Scope

- `src/control-server/invite/invite-lifecycle.ts`
- `src/control-server/invite/invite-acceptance.ts`
- `src/control-server/persistence/confirmation-code-repository.ts`
- `src/control-server/persistence/repository-runner-binding.ts`
- `src/control-server/persistence/request-repository.ts`
- `src/app/api/projects/[projectId]/requests/route.ts`
- `src/app/api/projects/[projectId]/invites/route.ts`
- `src/app/api/projects/[projectId]/roles/route.ts`
- `src/control-server/invite/invite-lifecycle-input.ts`
- `src/control-server/invite/invite-lifecycle-mapping.ts`
- `src/control-server/invite/invite-acceptance-input.ts`
- `src/control-server/invite/invite-acceptance-mapping.ts`
- `src/control-server/persistence/confirmation-code-repository-input.ts`
- `src/control-server/persistence/confirmation-code-repository-mapping.ts`
- `src/control-server/persistence/repository-runner-binding-input.ts`
- `src/control-server/persistence/repository-runner-binding-mapping.ts`
- `src/control-server/persistence/request-repository-input.ts`
- `src/control-server/persistence/request-repository-mapping.ts`
- `src/app/api/projects/[projectId]/requests/route-input.ts`
- `src/app/api/projects/[projectId]/requests/route-serialization.ts`
- `src/app/api/projects/[projectId]/invites/route-input.ts`
- `src/app/api/projects/[projectId]/invites/route-serialization.ts`
- `src/app/api/projects/[projectId]/roles/route-input.ts`
- `src/app/api/projects/[projectId]/roles/route-serialization.ts`
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-F2/`

## 対象

- [x] Invite lifecycle／acceptanceとConfirmation code repositoryの入力、状態遷移、Persistence mappingを責務ごとに分ける
- [x] Runner bindingとRequest repositoryのScope validation、Transaction mapping、Query／Mutationを責務ごとに分ける
- [x] Route decoding、認証・Role／Capability／Project Scope確認、Domain呼出し、Response serializationをRoute glueから分ける
- [x] 既存のServer側認証・認可とTransaction境界を各Moduleで一度だけ適用し、UI隠蔽や重複経路を追加しない
- [x] 既存CallerとTestを維持し、不要な互換Layer、依存Package、新規API経路を追加しない

## 対象外

- API／Session／Role／Capability／Project Scope／Persistence契約、Schema、Migration、認証・認可方針の変更
- 対象外のRoute、Control Server Module、Product Test、requirements、Ticket、Summaryの書換え
- Next.jsのVersion変更、Vercel固有機能、外部Service接続、全体回帰Commandの子Ticket内での反復実行

## 受け入れ条件

- [x] Route Handlerは既存の入力検証、認証、Role／Capability／Project Scope確認、Response契約を保持する
- [x] Domain／Persistence Moduleは既存のTransaction、version／state invariant、error normalizationを保持する
- [x] 8つの対象Moduleの全既存Callerが解決し、不要な再Export・互換Layer・重複型定義がない
- [x] 対応する既存Unit／Integration Testの契約を維持し、Test変更は分割に必要な最小範囲に限る
- [x] 対象外のSource、requirements、Ticket、Schema、Migration、依存Packageに変更がない
- [x] Summaryに変更Module、Server／Client境界、認可・Transaction境界、局所Validation、未分割理由を記録する

## 検証

- [x] `npm run typecheck:web`
- [x] `npm run typecheck:repository-remaining`
- [x] Invite／Confirmation／Runner Binding／Requestの対応Unit・Integration Testの局所実行
- [x] `git diff --check`

## Coordinator受入確認

- 実差分はWrite Scopeに列挙した8つの対象Facade、そこから抽出した16の内部Module、F2 Summary、およびWrite Scopeの明示化に限定されている。対象外のTest、requirements、Schema、Migration、依存Packageの差分はない。
- Routeの入力解析／Response serializationを分離しつつ、認証、CSRF、Role／Capability、Project Scope、Domain呼出し、Transaction境界はFacade側に保持されている。既存公開Caller向けのExport解決も確認した。
- Worker Summary `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-F2/20260904T041514Z-worker-1.md` とReport `implementation-tasks/runtime/worker-host/worker-1/AWOP-10-18-C3-F2/attempt-01/coordination-report.json` を確認した。
- Worker実行結果：`npm run typecheck:web`、`npm run typecheck:repository-remaining`、`npm run build:repository-remaining:compiled`、対象ESLint、`git diff --check` は成功。対象compiled Testは45件成功、39件Skip、0件失敗、Invite Acceptance Unit Testは6件成功、0件失敗。
- 専用PostgreSQLを必要とするIntegration TestのSkipは既存のopt-in条件によるもので、全体回帰とIntegration Gateは統合Snapshot／PR CIへ委譲する。

## 実装メモ

App RouterのRoute Handlerは公開されうる信頼境界として扱う。Routeを薄くするために認証や認可を別経路へ移して省略しない。明確な責務境界がないFileは現状維持とし、Summaryに理由を残す。

## Coordinator実行記録

- Group：AWOP-10-18
- Integration target：`main`
- Group Branch：`coordination/awop-10-18-cleanup`
- 所有者：Coordinator
- Base commit：`681faf7c5af780869a04f9ae303e297e685037b8`
- 起点Summary：`implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3/20260904T014052Z-worker-3.md`
