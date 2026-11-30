# AWOP-10-35-C7: Cancel拒否のエラー変換を既存所有者へ集約

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：AWOP-10-35の元計画3-B、`requirements/07-conflict-and-gates.md` 12.5
- 対応AC：該当なし（利用者依頼）
- 依存：なし。C0の形式的受入は実装依存にしない。

## 目的

Cancel開始Transactionと公開assertionで重複していた拒否結果のエラー変換を既存 `assertTaskCancelAllowed` に集約し、安全条件の更新時に同じ規則を同期修正する必要をなくす。

## Write Scope

- `control-plane:src/control-server/task-assignment/cancel-state-machine.ts`
- `control-plane:tests/unit/awop-07-11-c0-cancel-state-machine.test.ts`

## 対象

- [x] Cancel開始処理の既存evaluate呼出しをassertionへ置換し、直後の重複エラー変換だけを除く。
- [x] 公開assertionの拒否コード・許可結果を観測する既存Unitを補い、必要な実DB確認へ対応付ける。

## 対象外

新しい型・Module・Import・wrapper、Transaction分割、state／CAS／認可／操作順序の変更、Schema・Protocol・CI・依存変更、既存の別不具合修正。

## 受け入れ条件

- [x] 拒否結果の変換は既存assertionが所有し、開始Transaction内の重複変換がない。既存引数、評価回数、返却結果と公開エラーコードを保持する。
- [x] Membershipの再認可、入口のterminal拒否とpure判断の異なる優先順、Task CAS→Execution／Command失効→Safety CANCEL→Claim／Lease→Queue→履歴／Auditの順序、Serializable／retry／rollbackを保持する。
- [x] 対象Unit、関連emitの型検査、変更PathのLintとdiff checkが成功する。Coordinatorが専用使い捨てDBでCancel C0と認可・offline race C2の既存Integrationを実行し、失敗・skipなしを確認する。
- [x] 独立レビュー、差分限定と既存Node／CI変更の保持を確認する。不要になった旧変換だけを除き、状態の所有者や安全条件を新設しない。

## 検証と分担

Workerは既存configを用いた必要emit、公開Unit、変更Path ESLint、`git diff --check` と全体差分の帰属を確認する。Coordinatorは報告後の現Sourceで必須DBと独立レビューを行い、全条件を満たしてから受け入れる。DB・レビュー待ちを実行済みと報告しない。全体checkは後続の同じControl Plane変更をまとめた最終Snapshotで一度実行する。

UnitはDONE・旧Version／Execution・一般拒否・到達可能なprojection不整合の公開コードと許可結果を確認する。既に保護されているケースを複製せず、到達不能な分岐のためにprivate seamや実装の写しを増やさない。

## 根拠

[静的調査](../../summaries/2026-10/22/20261022T152249Z-state-refactor-design-20261022-slot-1-attempt-01.md)と現在Sourceを直接照合した。既存の純粋判断、Transaction、terminal整理は別々の正当な責務であり、その境界は維持する。
