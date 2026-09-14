# AWOP-10-25: Task Execution実装の残存Lifecycle責務分離

- 状態：DONE
- 優先度：P2
- 見積もり：2人日
- 対応要件：なし（既存Runner実装の保守性整理）
- 対応AC：AWOP-10-22の公開Entry pointと挙動維持
- 依存：AWOP-10-22、AWOP-10-18-C3-R4の受入済みSnapshot
- 実行先Repository：`runner`

## 目的

AWOP-10-22で入力境界を分離したTask Execution実装に残るContract、OS／Process boundary、Queue／Permission gate、Execution lifecycleの責務を、既存Entry pointと安全停止契約を維持したまま整理する。

## Write Scope

- `task-execution.ts`
- `task-execution-input.ts`
- `task-execution-contract.ts`
- `task-execution-gates.ts`
- `task-execution-lifecycle.ts`
- `task-execution-process.ts`

WorkerはRuntime Repositoryの実装ファイルだけを変更し、Ticket、Summary、Test、設定、Schema、Packageは変更しない。`runner-task-ingress.ts`と`main.ts`から解決される既存の公開型・Factory・aliasは維持する。

## 対象

- [ ] Task ExecutionのContract／result normalization、OS／Process boundary、Permission／Resource gate、Execution／Stop lifecycleを責務の所有者が明確な内部Moduleへ整理する
- [ ] 公開Entry pointとFactoryをcompositionに限定し、Task identity、Credential、Session／Execution、Stop／RecoveryのData ownerを複製しない
- [ ] Command／Result identity、再実行安全性、Process cleanup、Provider permission revocationの安全停止を維持する

## 対象外

- Control Plane／Protocol／API／公開Contractの変更
- Process、Credential、Keychain、Git、Worktree、Native adapterの仕様変更
- Test、README、Ticket、Summary、Package／CIの変更
- 行数だけを理由にした汎用Layer、重複型、不要な互換Facadeの追加

## 受け入れ条件

- [ ] `task-execution.ts`の既存公開Import、Factory、aliasと`runner-task-ingress.ts`／`main.ts`の利用経路が破壊的変更なく解決する
- [ ] Input、Process、Permission、Execution lifecycleのData ownerと状態遷移が内部Module間で二重所有されない
- [ ] Invalid input、cancel／stop、permission revocation、Process failure、recoveryの既存否定系が同じコード経路で通過する
- [ ] 結果の各Moduleが単一の変更理由を持ち、実装ファイル以外に変更がない

## 検証

- [ ] `npm run typecheck`
- [ ] `npm test`
- [ ] Runner Integration Test（既存CI収集対象を含む）
- [ ] `npm run build`
- [ ] `git diff --check`

## 実装メモ

AWOP-10-22のInput境界と既存のRunner compositionを再利用する。公開型・Factoryを新設せず、Contract、OS／Process、Permission、Execution lifecycleの変更理由に沿って分離する。
