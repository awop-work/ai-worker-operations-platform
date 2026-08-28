# AWOP-04-04-D1: Explore受理と次処理DONE条件

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.3〜7.4、`requirements/13-decisions.md` A-17
- 対応AC：AC-16
- 親チケット：AWOP-04-04
- 依存：AWOP-04-04-D0、AWOP-04-03

## 目的

Explore ResultのSupervisor受理と次処理決定を保存し、Evidence不足や次処理未決定ではDONEにしない。

## 対象

- [ ] SupervisorのResult受理を保存する
- [ ] Implementation、追加Explore、Human Gate、対応不要を次処理として扱う
- [ ] 調査不足／Evidence不足時のDONEを拒否する
- [ ] 実装が必要なら別Implementation Taskを作る

## 受け入れ条件

- [ ] Supervisorが受理し次処理を決めるまでDONEにしない
- [ ] 調査限界をEvidence付きで提出した場合は原因未特定でも正常終了できる
- [ ] Explore DONEへGit統合条件を要求しない

## 検証

- [ ] Evidence不足、次処理未決定、旧Execution Resultの否定Test
