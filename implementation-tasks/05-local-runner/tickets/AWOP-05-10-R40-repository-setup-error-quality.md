# AWOP-05-10-R40: Runner Repository設定Errorの品質Gate修正

- 状態：DONE
- 所有Repository：awop-control-plane
- Environment Profile：none
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：requirements/05-local-runner.md
- 依存：AWOP-05-10-R30（DONE）
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：develop

## 目的

PR #131の最終CIでcheck:no-classes:runがRunnerRepositorySetupErrorのclass宣言を拒否した。既存の型付きError constructor方式へ置き換え、HTTP status、instanceof、メッセージと認可・競合の挙動を保持する。公開Contract・Schema・Migration・依存を変更しない。

## Write Scope

- `src/control-server/runner-transport/runner-repository-setup.ts`
- `tests/unit/runner-repository-setup.test.ts`（必要な検証追加だけ）

不足するScopeはCoordinatorへ返す。通常Checkout、他者差分、秘密・DB・外部サービス、Commit／Pushは操作しない。

## 検証・引渡し

既存共通Error constructorと呼出元を確認して最小修正する。class拒否Gateを修正前失敗・修正後成功で確認し、対象Test・型検査・対象Lint・diff checkを実行する。DB操作は不要。全体CIをCoordinatorが最終Headで確認し、成功済み全体検証は繰り返さない。

## 受け入れ条件

- [x] class宣言を既存方式へ置き換え、check:no-classesの品質Gateが成功する
- [x] Errorのstatus・instanceof・HTTP応答と認可・競合の挙動を保持する
- [x] 対象Test・型検査・Lint・diff checkが成功し、公開Contract・永続Dataを変更しない

## Coordinator準備

R30はDONE、最終CIの失敗箇所は明確で外部前提なし。既存Group BranchのControl Plane Worktreeは対象Scopeがclean、WorkerはIDLE。依存・Gate・非重複Scopeを確認してREADYにした。

## Coordinator受入

completed Reportと二ファイルの差分を確認・回収。既存createErrorConstructorを使用し、status・Errorと固有Errorのinstanceof・メッセージを保持。nameは共通方式の固有型名となり、HTTP出力には含まれない。認可・Transaction・競合変換は不変。class Gateの修正前失敗／修正後0件、対象5Test、二target型検査、Lint、diff checkを確認して三ACを受入。DB処理変更なしで既存DB Evidenceを維持する。
