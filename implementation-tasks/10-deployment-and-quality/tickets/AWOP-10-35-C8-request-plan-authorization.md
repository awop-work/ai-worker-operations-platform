# AWOP-10-35-C8: Plan更新の認可結果照合を局所化

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：AWOP-10-35の元計画3-A、`requirements/03-request-contract.md` の本人・Project・Plan更新権限
- 対応AC：該当なし（利用者依頼）
- 依存：なし。Control Plane内のcompiler出力はC7と直列で更新する。

## 目的

Plan更新の2入口で重複する認可結果の照合を同じprivate predicateへまとめ、認可I/Oと後続のPlan状態判断を元の位置に保つ。

## Write Scope

- `control-plane:src/control-server/request/request-plan-control.ts`
- `control-plane:tests/unit/awop-09-21-c2-request-plan-control.test.ts`
- `control-plane:tests/unit/awop-09-21-c16-plan-route.test.ts`

## 対象

- [ ] 同じ更新側2箇所のALLOWED／user／Project／operation照合をprivate predicateへ集約する。
- [ ] 公開入口から不正なALLOWED identity、拒否・例外時の作用停止、既存の読み取り動作を確認する。

## 対象外

読み取り側のproperty評価順変更、認可I/Oやcatchの移動、Requester／承認済みPlan／割当／Versionの判断統合、Map・永続化・再送の仕様変更、Plan依存関係の既存不具合候補の修正、公開API・Protocol・依存変更。

## 受け入れ条件

- [x] 同一の更新照合2箇所だけをprivate predicateに置換し、元のisRecord→outcome→userId→projectId→operationKeyの短絡評価・propertyアクセス順・回数を維持する。新しいModule／export／型・汎用frameworkは作らない。
- [x] 認可呼出しと入力・Plan読み出し・後続状態判断・副作用・例外伝播の位置を保持する。読み取りは元のProject→user順と例外時falseを保ち、更新の拒否は既存の公開エラーになる。
- [x] 対象UnitとRoute Unit、関連emitの型検査、変更PathのLint・diff checkが成功する。既存のdeny／stale／本人／割当条件を保持し、未保護の誤identityと無作用の観測だけを補う。
- [x] 独立レビューとSource比較で同値性・不要な重複除去・既存Node／CI／C7差分の保持を確認する。全体checkと関連DB回帰をCoordinatorの最終Snapshotへ引き渡す。

## 検証と分担

Workerは現configを使う必要emitと2つの既存Unitを明示実行し、変更PathのESLintと差分検査を行う。Coordinatorは独立レビューと後続の共通DB・全体回帰を担当する。公開仕様・Transaction・DB queryを変えないこの局所predicateの受入で、未実行の全体回帰を成功とは扱わない。

## 実装メモ

既存調査は3箇所を候補にしたが、現在Sourceの読み取りはprojectIdを先に、更新2箇所はuserIdを先に読む。getter／Proxyと例外優先順を保つため、見た目だけを根拠に読み取りまで同じ順へ変更しない。既に別の役割を持つTask Transport、reply recovery、transaction ownerを機械的に分割しない。

## 2026-11-18の受け入れ

現行差分、受け入れ条件、検証結果と独立レビューを照合し、Coordinator が受け入れた。[Coordinatorの現行受け入れ記録](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35/20261118T080535Z-coordinator-acceptance.md)
