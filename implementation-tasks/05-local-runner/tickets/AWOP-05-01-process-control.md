# AWOP-05-01-P1: process group停止と子process制御

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 親チケット：AWOP-05-01
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7
- 対応AC：AC-21、20.1共通安全確認
- 依存：AWOP-13-04

## 目的

Task用processを専用process groupで起動し、子processを含めて猶予付き停止と強制停止が成立するか実macOSで確認する。

## 対象

- [x] AI CLIとRepository由来Commandを専用process groupで起動する試作を作る
- [x] SIGTERMを無視する子process、孫process、daemon化を含む停止試験を行う
- [x] 停止猶予、強制終了、終了状態、残存processの検査結果を記録する
- [x] 対応macOS版、必要権限、既知の制約を整理する

## 対象外

- Production用Runnerの常駐実装
- File、Network、ResourceのOS隔離方式
- 未知の第三者Repositoryの実行

## 受け入れ条件

- [x] SIGTERMを無視する子processを含め、指定猶予後にprocess group全体を停止できる
- [x] 停止後に対象processと子processが残っていないことを検査できる
- [x] 停止できない環境を安全停止またはRelease blockerとして判定できる

## 検証

- [x] Unit Test：process停止Policyと猶予判定
- [x] Integration Test：実macOS上のprocess tree停止
- [x] 否定系：SIGTERM無視、子process、孫process、daemon化

## 実装メモ

AWOP-13-04のProcess Group試験を再利用する。停止できたように見せるpollingや親processだけの終了を成功条件にしない。

## Coordinator Review

`w2-awop-05-01-p1-process-control` と `w2-awop-05-01-p1-unit-test` の実差分、Summary、実macOS上の4件のIntegration Test、Unit Testを確認した。専用process group、SIGTERM猶予後のSIGKILL、親・孫processの残存検査、detach daemonの`RELEASE_BLOCKER`判定、Policy入力・signal・猶予判定・停止済みgroupの冪等性を確認済みである。Coordinator側でもUnit Test 6件Pass・1件macOS条件Skip、構文検査、Lint、Runner Build、`git diff --check`を再実行して成功したため、P1を`DONE`とする。さらにR1でRepository engine適合のNode.js 24.18.0／npm 11.16.0によるBuild、Typecheck、対象Test、Process Group Spikeを再確認した。別macOS版、別権限、Production Runner接続は後続Ticketで扱う。
