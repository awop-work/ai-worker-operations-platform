# AWOP-10-27: Runner Task Execution入力／Gateの残存責務分離

- 状態：DONE
- 優先度：P2
- 見積もり：2人日
- 対応要件：なし（既存Runnerの保守性整理）
- 対応AC：AWOP-10-25の公開Contractと挙動維持
- 依存：AWOP-10-25、AWOP-10-18-C3-R4の受入済みSnapshot
- 実行先Repository：`runner`

## 目的

AWOP-10-25で分離したTask Executionの入力ParserとGate Moduleに残るProvider Permission、Execution Scope、Capability／Queue／Resource準備の変更理由を、公開入口とfail-closed挙動を維持したまま整理する。

## Write Scope

- `task-execution-input.ts`
- `task-execution-gates.ts`
- `task-execution-provider-permission-input.ts`
- `task-execution-scope-input.ts`
- `task-execution-gate-capabilities.ts`
- `task-execution-gate-preparation.ts`
- `task-execution-provider-permission-revocation.ts`

WorkerはRunner Runtime Repositoryの実装ファイルだけを変更し、Ticket、Summary、Test、設定、Protocol、Control Plane、Packageは変更しない。`runner-task-ingress.ts`、`main.ts`、`task-execution.ts`から解決される公開型・Factory・alias・Result shapeは維持する。

## 対象

- [x] Task inputのProvider Permission envelope、command／args、Execution Scope検証を変更理由ごとの内部Moduleへ整理する
- [x] Gate capability読込、Queue／Resource／Worktree準備、Provider Permission revocationをData ownerごとに分離する
- [x] 公開Facadeの再export、identity／scope検証、fail-closed結果、停止・revocation経路を維持する

## 対象外

- Protocol／Control Plane／公開Contract／Task状態／Result shapeの変更
- Process spawn、stop／recovery、Permission仕様、Queue順序、Resource制限値の変更
- Test、README、Ticket、Summary、設定、Package／CIの変更
- 行数だけを理由にした汎用Layer、重複型、不要な互換Facadeの追加

## 受け入れ条件

- [x] 既存 `task-execution-input.ts`、`task-execution-gates.ts` の公開ImportとResultが同じPathから解決する
- [x] Provider Permission、Execution Scope、Capability／Queue／Resource GateのData ownerが二重所有されない
- [x] malformed input、availability／authorization denial、safe stop／revocationの既存Unit／Integration Testが同じ結果を返す
- [x] 結果の各Moduleが単一の変更理由を持ち、Runner以外のRepositoryに変更がない

## 検証

- [x] `npm run typecheck`
- [x] `npm test`
- [x] `npm run test:integration`
- [x] `npm run build`
- [x] Architecture／file-size check、Lint、`git diff --check`

## 実装メモ

AWOP-10-25のContract／Lifecycle／Process Moduleを再利用する。公開 `task-execution.ts` の入口を迂回せず、入力・Capability準備・revocationの境界だけを明示する。
