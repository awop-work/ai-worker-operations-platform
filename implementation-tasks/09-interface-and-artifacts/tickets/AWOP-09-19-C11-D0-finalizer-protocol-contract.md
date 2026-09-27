# AWOP-09-19-C11-D0: Runner Finalizer Protocol契約

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 対応要件：[04](../../../requirements/04-workflow.md) 7.7、[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 親：AWOP-09-19-C11
- 依存：AWOP-04-09、AWOP-04-10
- 所有Repository：`awop-protocol`

## 目的

Control PlaneとLocal RunnerがCommit・Push・Draft PRの操作と結果を安全に共有する、検証可能なProtocol契約を追加する。

## Write Scope

- `runner-api/runner-protocol-contract.ts`
- `runner-api/index.ts`
- `tests/runner-protocol-contract.test.ts`

## 対象

- [x] 3種類のFinalizer操作と結果を識別できるVersion付きの型付き契約を追加する
- [x] CommandとResultを同じOperation ID、Project、Repository、Task、検証済みSnapshotへ結び付ける
- [x] 操作ごとの完了情報を構造化し、任意のShell Command、Credential、秘密をProtocolへ含めない
- [x] 未知Version、未知操作、欠落・余分なField、不正なProject／Task／Operation識別子を拒否する

## 対象外

- GitやGitHub CLIの実行、Control Plane Route、保存設定の読取
- 外部Repository／GitHubへの接続

## 受け入れ条件

- [x] Commit・Push・Draft PRの要求と成功・安全停止結果を曖昧な文字列に頼らず識別できる
- [x] Project越境、Operation ID不一致、未知Versionなどの否定系を契約Parserが拒否する
- [x] Protocolの既存Version互換性を壊さず、Runner APIのPublic Exportから利用できる

## 検証

- [x] Protocol Contract Test、Typecheck、Build、`git diff --check`

## Coordinator Review

Worker-2のcompleted Reportを確認後に回収した。実差分はWrite Scope内の`runner-api/runner-protocol-contract.ts`追加と`tests/runner-protocol-contract.test.ts`追加のみ。COMMIT／PUSH／DRAFT_PRの型付きCommand・Result、Operation ID／Project／Repository／Task／Snapshot／Digest結合、安全停止Code、余分なField・未知Version・不正識別子・Project越境・Credential／Shell項目の拒否を確認した。公開`runner-api/index.ts`からのImportもTestされ、既存Exportの変更は不要だった。Reportに記録されたTypecheck、50件のTest、Build、pack dry-run、Export smoke check、`git diff --check`はすべて成功。`_accept AWOP-09-19-C11-D0`でDONE。
