# AWOP-10-18-C3-F2: Invite／Request責務分割

- 状態：BACKLOG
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
- 上記8 Moduleから抽出する新規内部Module（各対象Moduleの所属Directoryに直接対応するFileのみ）
- `implementation-tasks/summaries/AWOP-10-18-C3-F2/`

## 対象

- [ ] Invite lifecycle／acceptanceとConfirmation code repositoryの入力、状態遷移、Persistence mappingを責務ごとに分ける
- [ ] Runner bindingとRequest repositoryのScope validation、Transaction mapping、Query／Mutationを責務ごとに分ける
- [ ] Route decoding、認証・Role／Capability／Project Scope確認、Domain呼出し、Response serializationをRoute glueから分ける
- [ ] 既存のServer側認証・認可とTransaction境界を各Moduleで一度だけ適用し、UI隠蔽や重複経路を追加しない
- [ ] 既存CallerとTestを維持し、不要な互換Layer、依存Package、新規API経路を追加しない

## 対象外

- API／Session／Role／Capability／Project Scope／Persistence契約、Schema、Migration、認証・認可方針の変更
- 対象外のRoute、Control Server Module、Product Test、requirements、Ticket、Summaryの書換え
- Next.jsのVersion変更、Vercel固有機能、外部Service接続、全体回帰Commandの子Ticket内での反復実行

## 受け入れ条件

- [ ] Route Handlerは既存の入力検証、認証、Role／Capability／Project Scope確認、Response契約を保持する
- [ ] Domain／Persistence Moduleは既存のTransaction、version／state invariant、error normalizationを保持する
- [ ] 8つの対象Moduleの全既存Callerが解決し、不要な再Export・互換Layer・重複型定義がない
- [ ] 対応する既存Unit／Integration Testの契約を維持し、Test変更は分割に必要な最小範囲に限る
- [ ] 対象外のSource、requirements、Ticket、Schema、Migration、依存Packageに変更がない
- [ ] Summaryに変更Module、Server／Client境界、認可・Transaction境界、局所Validation、未分割理由を記録する

## 検証

- [ ] `npm run typecheck:web`
- [ ] `npm run typecheck:repository-remaining`
- [ ] Invite／Confirmation／Runner Binding／Requestの対応Unit・Integration Testの局所実行
- [ ] `git diff --check`

## 実装メモ

App RouterのRoute Handlerは公開されうる信頼境界として扱う。Routeを薄くするために認証や認可を別経路へ移して省略しない。明確な責務境界がないFileは現状維持とし、Summaryに理由を残す。

## Coordinator実行記録

- Group：AWOP-10-18
- Integration target：`main`
- Group Branch：`coordination/awop-10-18-cleanup`
- 所有者：Coordinator
- Base commit：`681faf7c5af780869a04f9ae303e297e685037b8`
- 起点Summary：`implementation-tasks/summaries/AWOP-10-18-C3/20260904T014052Z-worker-3.md`
