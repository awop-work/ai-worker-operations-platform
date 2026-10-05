# 通常チャットから質問・契約ドラフトへ進める実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans for native execution, or superpowers:subagent-driven-development if the user selects delegated execution. Steps use checkbox syntax for tracking.

**Goal:** Web／CLIで始めた依頼を、RunnerのAI応答から確認質問・契約ドラフト保存へ接続し、Requesterの承認待ちまで進める。

**Architecture:** 通常会話Commandにサーバー検証済みの要件整理contextを付け、Resultで返信文と構造化した判断を返す。Control Planeが既存のQuestion／Task Contract validatorと永続化を使って判断を適用する。状態・保存・配送の同一性はサーバーが管理する。

**Tech Stack:** TypeScript、既存Node CLI adapters、Prisma／PostgreSQL、既存Next.js API。依存ライブラリの新規取得は不要。

**Spec:** [承認済み設計](../specs/2026-10-05-request-intake-conversation-design.md)

## Global Constraints

- 自動承認、既存依頼の再送、一括変換、開発DBのResetを行わない。
- 読み取り専用のRepository参照、Secret Scanner、Project／本人／Runner session／restore generationの検証を維持する。
- Runtime Sourceを他Repositoryから直接Importしない。公開DTOとvalidatorはProtocolが所有する。
- 固定Protocol依存をfloating branchへ変えない。公開・Commit・Push・公証・インストールは本計画のローカル検証に含めない。
- 既存の未Commit差分を保護する。変更前の差分を保存し、今回変更した箇所を識別できるようにする。

## Review Focus

- 挨拶や雑談だけで契約を作らない。
- 追加メッセージと応答の順序が逆転したとき、古い応答で最新の内容を上書きしない。
- 未回答質問や意図の矛盾が残るとき、契約ドラフト提出へ進まない。
- 保存途中の失敗・再配送・再起動で質問やドラフトを二重作成せず、結果だけ適用済みにしない。
- 古いRunnerのテキストのみの結果は会話として表示できるが、契約作成成功として表示しない。

## Task 1: 共有する要件整理契約

**Files:** `awop-protocol/runner-api/request-intake-contract.ts`（新規）、`runner-api/runner-protocol-contract.ts`、`runner-api/index.ts`、`tests/request-intake-contract.test.ts`（新規）。Control Planeの既存 `src/control-server/task-contract/task-contract-schema.ts` と `src/control-server/request/clarifying-contract.ts` の純粋なDTO／validatorを共有契約へ移し、既存Import先は再exportで維持する。

**Interfaces:** `RunnerRequestIntakeDecision` は `CONTINUE`、`CLARIFYING`、`CONTRACT_DRAFT` の判別共用体。`parseRunnerRequestIntakeDecision(value: unknown)` が検証する。質問・契約内容は既存schemaの項目・制限を維持する。`RunnerRequestIntakeContext` はRequest snapshot、順序付き会話、未回答質問、現在のドラフト、利用可能なRepository識別子を保持する。

- [ ] 既存schemaの互換テストを先に固定し、移動前と同じ許容／拒否を保証する。
- [ ] CONTINUEに質問や契約を混在させる入力、不正scope、未知field、空の必須値を拒否するテストを先に追加する。
- [ ] CommandのcontextとResultのdecisionを分けてparseする。既存のREQUEST_MESSAGE／REQUEST_ANSWERのtextだけの形は維持する。
- [ ] 通常会話以外のoperationにintake decisionを付ける入力、Commandと異なるIdentity、結果に持ち込まれたCommand contextを拒否する。
- [ ] `npm run typecheck` とProtocol対象テストを実行する。Consumerの検証にはローカル配布物を隔離した検証用コピーで使用し、固定依存の公開更新とは区別する。

## Task 2: 会話履歴・質問・参照情報をCommandへ接続

**Files:** Control Plane `src/control-server/request/request-intake-context.ts`（新規）、`request-plan-control.ts`、`request-production-composition.ts`、`tests/unit/request-intake-context.test.ts`（新規）。

**Interfaces:** `RequestIntakeContextReader.read({ projectContext, requestId, requesterUserId }): Promise<RunnerRequestIntakeContext | null>`。サーバーが読み取った値だけでcontextを組み立てる。

- [ ] 他人の依頼、異なるProject、退会済みユーザーにはcontextを返さないテストを追加する。
- [ ] User／AI双方の会話と未回答質問を順序通り含め、同じ初回メッセージを二重に含めないテストを追加する。
- [ ] Repository情報は許可されたProject bindingから読み、ローカル絶対パスやCredentialを含めない。
- [ ] `appendMessage` の保存後にcontextを読み、通常会話Commandへ接続する。未承認Requestのみを対象とし、既存Task Plan等へ影響させない。
- [ ] Request versionだけで新しいメッセージを区別できない場合は、既存の会話sequenceをcontextの更新基準として検証する。後続メッセージを無視した古い結果を適用しないテストを追加する。

## Task 3: Runnerの構造化応答

**Files:** Runner `src/runtime/request-intake-conversation.ts`（新規）、`src/runtime/cli-adapters/local-cli-adapter.ts`、`src/runtime/runner-conversation-production-host.ts`、`tests/unit/request-intake-conversation.test.ts`（新規）。

**Interfaces:** `createRequestIntakeConversationAdapter(adapter: LocalCliAdapter): LocalCliAdapter`。通常会話でintake contextがあるときにだけ要件整理指示を加え、共通parserで検証したdecisionとtextを返す。

- [ ] CLI代替プロセスで、会話履歴・質問の回答・許可済みRepository参照が渡ることを確認する。
- [ ] 挨拶はCONTINUE、不足情報はCLARIFYING、契約内容が揃った入力はCONTRACT_DRAFTになる固定応答を使い、出力のparseと配送を検証する。代替プロセスの成功をAIの意味判断の実測とは扱わない。
- [ ] 要件整理指示には承認済み設計の判断基準を記載する。利用者へ不要な全項目の質問を強制せず、参照可能な情報は調べる。
- [ ] Codexの最終agent messageとClaudeの最終結果からJSONを取り出し、自由文・壊れたJSONを契約として扱わない。
- [ ] Secret Scanner、読み取り専用、古いsession、stop、配送再試行の既存テストを実行する。

## Task 4: 状態・質問・ドラフトの永続適用

**Files:** Control Plane `src/control-server/request/request-intake-result-ingress.ts`（新規）、`request-plan-control.ts`、`request-production-composition.ts`、`src/control-server/persistence/request-conversation-operation-repository.ts`、質問／ドラフトRepositoryの既存transaction-bound entrypoint。`tests/integration/request-intake-conversation.test.ts`（新規）。

**Interfaces:** `RequestIntakeResultIngress.accept({ projectContext, requesterUserId, delivery }): Promise<void>`。既存のResult reservationを保持して検証・永続適用し、成功後だけ完了記録を付ける。

- [ ] 専用Test DBで、不足依頼→CLARIFYING＋質問、質問への回答→CONTRACT_DRAFT＋ドラフト→AWAITING_REQUESTER_APPROVALを通す失敗テストを先に追加する。
- [ ] AIが返したIdentifierを認可に使わず、現在のCommand／Request／Runner bindingを再照合する。Repository・Evidence参照も既存validatorで検証する。
- [ ] 質問の解決と新しい質問の保存、必要な状態遷移、ドラフト保存・提出を同一transactionへ束ねる。Task／Executionは作らない。
- [ ] 同一operationの永続記録を再配送時の判定に使い、同時配送でも一度だけ適用する。保存失敗時はrollbackし、ResultをAPPLIEDにしない。
- [ ] 古いversion、会話sequenceの更新、session失効、権限失効、不正契約、未回答質問、重複配送、再起動後の再配送を専用Test DBで検証する。

## Task 5: 表示と完了確認

**Files:** Control Plane `src/control-server/request/request-conversation-history.ts`、Webの既存 `src/app/request-contract-approval.tsx` と対応テスト（表示契約の変更が必要な場合のみ）。

- [ ] AIの返信はtextだけを表示し、構造化JSONをチャットへ露出させない。既存質問UIとドラフトUIへ結果が表示されることを確認する。
- [ ] 旧形式の返信、SAFE_STOPPED、無効な構造化応答の表示が成功状態へ置き換わらないことを確認する。
- [ ] Protocol／Runner／Control Plane／必要なWebの型検査、対象テスト、diff checkを実行する。Integration testをCIの収集対象へ含める。
- [ ] 外部AIの呼び出しを伴わないローカル経路の検証結果を報告し、実AI・配布版・公開固定依存の未確認事項を分ける。既存依頼を再送しない。

## 実行方法と配布の境界

同じセッションで順に実装する方法を推奨する。共有契約、入力context、Runner応答、永続適用が互いに依存するため、先行Taskの契約を確認してから次へ進む。実装中に設計変更が必要になった場合は変更理由と影響範囲を報告する。

ローカルでの実装・検証後も、利用中のRunner 0.1.30へ自動で機能が追加されることはない。固定Protocol依存の公開更新とRunner配布・公証は、レビュー可能な変更と配布物を用意してから別途承認対象を明示する。

## 正式Ticketによる実行

実装依頼を受け、Coordinatorが既存の3 Worker Hostで実行する。進捗の正本は次のTicketとし、上記チェックは受入Evidenceの確認後に更新する。

- Task 1：[AWOP-05-10-R68](../../../implementation-tasks/05-local-runner/tickets/AWOP-05-10-R68-request-intake-protocol.md)。Protocol担当Workerへ割当済み。
- Task 2・4：[AWOP-05-10-R69](../../../implementation-tasks/05-local-runner/tickets/AWOP-05-10-R69-request-intake-server.md)。共有契約の受入と既存R63の限定テスト修正の回収後に着手。
- Task 3：[AWOP-05-10-R70](../../../implementation-tasks/05-local-runner/tickets/AWOP-05-10-R70-request-intake-runner.md)。共有契約とサーバーContextの固定後に着手。
- Task 5：[AWOP-05-10-R71](../../../implementation-tasks/05-local-runner/tickets/AWOP-05-10-R71-request-intake-integration.md)。実Runner代替プロセス・production経路・専用DBで結合確認し、必要な表示変更だけを判断する。

既存の純粋なContract／Question validatorは、それぞれProtocol内の小さなmoduleへ移し、intake契約から参照する。既存schemaの挙動とControl Plane側Importを保持する配置変更である。R63／R67が担当する承認後のTask作成は別の継続作業とし、この計画では承認待ちまでを検証する。
