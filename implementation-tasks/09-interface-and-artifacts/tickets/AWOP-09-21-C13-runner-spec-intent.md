# AWOP-09-21-C13: Supervisorが仕様変更と独立した食い違いを判定する

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/07-conflict-and-gates.md`（07-conflict-and-gates、12-acceptance-scenarios AC-04、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-21-C0、AWOP-09-21-C3、AWOP-09-21-C13-D0、AWOP-09-21-C13-D1
- 所有Repository：`awop-runner`

## 目的

Supervisorが仕様変更と独立した食い違いを判定する。

## Write Scope

- `src/`
- `tests/unit/`
- `tests/integration/`

## 対象

- [x] 新Requestと既存Task Contract／Mapの差を、仕様変更・独立した食い違い・意図不明に分類する
- [x] 意図不明は新Requesterへの質問へ戻し、根拠と提案をControl Planeへ構造化して渡す

## 対象外

- Human Gateの永続化・Web表示

## 受け入れ条件

- [x] 単なる仕様改訂をHuman Gate候補としない
- [x] 独立して有効な仕様の両立不能だけを競合候補とし、判断根拠を保存できる
- [x] 根拠不足を推測で確定せず質問へ戻す

## 検証

- [x] 変更・食い違い・不明の代表Fixture
- [x] 古いContract／Map、矛盾した回答の否定系

## 実装メモ

所有Repositoryは`awop-runner`。正式Ticketの受入済み仕様を正本とし、該当Repositoryの既存PRとmainの競合状態、Group Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。

## Coordinator Review（readiness）

依存C0／C3はDONE。Runnerの`coordination/awop-09-21-implementation`に両成果があり、C11は局所実装後の実Provider E2E待ちで現在Runner Workerを占有していない。C13は仕様変更、独立した食い違い、意図不明の分類と構造化根拠を扱い、外部Provider接続なしで先行できる。既存WorktreeにはC8-D1とC11の未Commit差分があるため、Workerはそれらを保持し、C13の変更PathとValidationを分離して報告する。既存差分のPath変更が必要なら内容を照合してから進める。

## Coordinator Review（attempt-01）

Workerは仕様変更・独立競合・意図不明の分類関数とUnit 8件を追加した。型検査と対象Testは成功。関数は本番Supervisor会話経路から未参照で、新Requesterへの質問配送とControl Planeへの全判定の構造化提案が未確認。`createSpecificationIntentControlPlanePayload`は意図不明の場合しか返さず、独立競合の根拠を後続C5へ渡せないため、同じTicketで本番接続とIntegrationを継続する。

## Coordinator Review（attempt-02）

C3 Supervisor会話経路への分類接続、C0の質問／回答配送、Map Version不整合時の安全停止と局所Testを確認した。根拠と提案はRunner内のDecision Sinkまでで、公開Protocol wireとControl Planeの永続受信Portがない。C13はIN_PROGRESSを維持し、[D0](./AWOP-09-21-C13-D0-protocol-spec-intent-review.md)と[D1](./AWOP-09-21-C13-D1-control-spec-intent-ingress.md)を前提として本番Sinkを接続する。Human Gate生成は後続C5が担当する。

## Coordinator Review（parallel retry）

D0の型付きWire契約はDONEで固定済み。D1のControl Plane永続受信はworker-1が修正中だが、Runner側はD0契約を用いるResult生成・送信と固定Stubによる局所検証を独立に進められる。RunnerのActive Workerはなく、C2の既存未Commit差分を保持してC13固有の変更・検証を分離する。D1の受入を前提とする実受信確認は後段に残し、GitHub公開・依存pin更新・全Runtime E2Eは親Gateまで行わない。

## Coordinator Review（attempt 3）

partial Reportを回収。質問・回答の構造化根拠がResult-only wireへ渡り、Journal／HTTP送信経路を通る局所34 TestとTypecheckは成功した。D1の実受信と正式依存pinは未確認で、`npm test`全体は270件到達後に終了しなかった。しかし新設`specification-intent-review-wire.ts`はD0で確定したPayload検証・Parser／Serializerを約395行再実装し、旧依存Revision向けの互換経路を製品Sourceへ残している。D0の公式契約をローカルBuild成果物として検証環境に導入し、Runner Sourceは公式型・Parser／Serializerを直接使う構成へ戻す。GitHub公開・lockfile更新は親Gateまで保留する。TicketはIN_PROGRESSで変更依頼する。

## Coordinator Review（attempt 4）

重複したPayload検証・Parser／Serializerを除き、Protocolの型と公開Parser／Serializerへ委譲する薄いAdapterを確認した。RunnerのC13局所12/12、C3会話24/24、Protocol契約36/36、Typecheck、Build、差分Checkは成功。依存C13-D1の専用DB Gateが未通過であり、実受信・根拠読取を確認できないため、C13はIN_PROGRESSを維持する。既存Runner差分を保持し、D1受入後に接続を確認する。正式依存pinと全Runtime E2Eは親の最終Gateへ残す。

## Coordinator Review（attempt 5・受入）

依存C13-D1は専用`awop_test`でIntegration 3/3・skip 0を確認してDONE。Runner側の仕様意図分類、質問・回答、D0型付きResult配送はC3会話・Journal・HTTP経路へ接続済みで、重複契約実装を含まない。C13局所12/12、C3対象回帰22/22、Typecheck、Test Compile、Build、`git diff --check`が成功。代表Fixtureと旧Version・矛盾回答の否定系を確認した。正式依存pin、clean install、Runner→Control Plane実受信・読取E2Eは親の最終Gateで実施する。
