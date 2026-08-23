# AWOP-05-01-P2-E1: OS Credential境界の検証環境調査

- 状態：DONE
- 優先度：P0
- 見積もり：0.5人日（受入Evidence支援。P2本体4人日とは別管理）
- 親チケット：AWOP-05-01-P2
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7、[09 Interface and Artifacts](../../../requirements/09-interface-and-artifacts.md) 節15.4〜16.3
- 依存：AWOP-05-01-P2、AWOP-13-04、AWOP-05-10

## 目的

P2の正式BlockerであるKeychain、SSH agent、Git credential helper／storeのOS拒否境界について、実Credentialを扱わずに検証できる環境方式と必要条件を調査する。調査結果を、次の実行可能なEvidence Taskへ接続する。

## 対象

- [ ] 現行macOSで利用可能な隔離方式、署名／entitlement、配布方式、対象Node／macOS版、必要権限を確認する
- [ ] Keychain、SSH agent、Git credential helper／storeを非秘密Fixtureで検証する最小構成を比較する
- [ ] 現環境で実行できる範囲と、専用環境・承認・追加設定が必要な範囲を分離する
- [ ] 拒否結果、到達marker、Exit status、Log安全性として保存すべきEvidence形式を定義する
- [ ] 解除に必要な入力を、環境、署名、権限、対象版、Fixture、検証Commandの単位で整理する

## 対象外

- 実Credential、利用者Keychain、実SSH鍵、実Git認証情報、外部Serviceへの接続
- sandbox profile、entitlement、署名、配布物、製品Runnerの実装
- P2の正式状態をEvidenceなしで解除すること

## 受け入れ条件

- [x] 少なくとも一つの推奨検証方式と、採用しない方式の理由が記録される
- [x] 次の実行TaskがそのままDispatchできる粒度で、必要な環境・権限・Fixture・判定条件が記録される
- [x] 現在の環境だけで完結できない条件がある場合、誰が何を準備するかと代替案が明記される
- [x] Credential値、Token、Socketの秘密情報、利用者データ、ローカル絶対PathをSummaryへ記録しない
- [x] Summary以外のRepositoryファイルを変更しない

## 検証

- [x] macOS隔離・署名・Credential APIの利用可能性を読み取り専用で確認する
- [x] P2、ADR-0003、AWOP-05-10、要件8.7の解除条件との整合性を確認する
- [x] Summaryの変更範囲と`git diff --check`を確認する

## 実装メモ

これは実装Taskではなく、P2の解除条件を具体化する読み取り専用調査である。実Credentialへ触れず、Synthetic Fixtureと拒否結果だけを対象にする。WorkerはTicket、README、`EXECUTION_ORDER.md`を変更せず、CoordinatorがReport受入後に正式P2の状態と次のEvidence Taskを更新する。

## Coordinator Review

`w2-awop-05-01-p2-e1-credential-boundary-environment-research` のReport、Summary、受入条件、実際のWorktree差分を確認した。Workerの変更はSummaryのみで、製品Code、Test、正式Ticket、README、ADR、設定、配布物への変更はなかった。現環境のNode.js 22／npm 10がRepositoryの対応版外であること、Nodeの署名／Gatekeeper評価不成立、sandbox／UNIX socket制約、B-06未承認を確認し、署名済みApp Sandbox Host＋専用macOSユーザーまたは一時VM、Node.js 24系、4つのSynthetic拒否Check、Safe Evidence形式という次の実行条件が具体化されているため、E1を`DONE`として受入した。

E1は調査Taskの完了であり、P2のOS Credential拒否Evidenceそのものではない。B-06の署名・entitlement・配布・対象版・権限条件と専用検証環境が未確定のため、正式P2は`BLOCKED`、Production Runnerは`DISABLED`／`RELEASE_BLOCKER`のままとする。同じ現環境でProbeを重複実行しない。
