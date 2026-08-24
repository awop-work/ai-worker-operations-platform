# AWOP-05-01-P2: File隔離とCredential境界

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 親チケット：AWOP-05-01
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7、[09 Interface and Artifacts](../../../requirements/09-interface-and-artifacts.md) 節15.4〜16.3
- 対応AC：AC-10、AC-21、20.1共通安全確認
- 依存：AWOP-13-04

## 目的

Task processが専用Worktree、Repository identity、Environment allowlistの許可範囲だけを扱えることを確認し、OS Credential境界の成立可否を実macOSで判定する。不成立時は成功扱いにせず、安全停止とAWOP-05-10への移管条件を記録する。

## 対象

- [x] Worktree外、親Directory、他RepositoryへのPathアクセス拒否試験を作る
- [x] symlink、path traversal、Repository差し替え、別Git identityの否定試験を行う
- [x] Keychain、Git credential helper、Git credential store、SSH agentのRunner Device Credential境界の成立可否を判定し、不成立時の安全停止とAWOP-05-10移管を記録する
- [x] realpath、専用Worktree、許可Pathの検査結果とOS権限の制約を記録する

## 対象外

- Control ServerのRepository Binding業務実装
- Worktree lifecycle、Commit、Push、PR作成
- Secret ScannerとArtifact本文の検査

## 受け入れ条件

- [x] Worktree外、他Repository、symlink escape、path traversalを拒否できる
- [x] Keychain、Git credential helper、Git credential store、SSH agentのOS拒否可否を判定し、不成立時に成功扱いせず`RELEASE_BLOCKER`としてAWOP-05-10へ移管できる
- [x] 制御できない境界を安全停止またはRelease blockerとして記録できる
- [x] ローカル絶対PathとCredential値をEvidenceへ記録しない

## 検証

- [x] Unit Test：Path allowlistとrealpath判定
- [x] Integration Test：実macOS上のWorktree、Environment、Credential境界の成立範囲
- [x] 否定系：symlink、path traversal、他Repository、Keychain、Git credential helper、Git credential store、SSH agentを検証し、不成立時の安全停止を確認する

## 実装メモ

AWOP-13-04のRepository identity、専用Worktree、symlink escape試験を引き継ぐ。AWOP-05-07の業務Bindingを先取りせず、OS強制境界の成立性に限定する。

## Coordinator Review

`w2-awop-05-01-p2-file-isolation`の実差分、Summary、Unit／Integration Testを確認した。Coordinator側でもUnit Test 7件Pass、Integration Test 3件Pass、Spikeの`PASS_WITH_BLOCKERS`、Lint、`git diff --check`を再実行した。realpath後の専用Worktree・Repository identity、外部Path・親Directory traversal・symlink escape・Repository差し替え拒否、明示環境変数allowlistを確認した。一方、実Keychain・SSH-agent・Git credential storeは安全上開いておらず、OS Credential境界は`RELEASE_BLOCKER`として未確認である。合成境界の検証Taskは受入するが、正式P2のCredential受入条件が未充足のためP2は`BLOCKED`とし、承認済み隔離環境での後続OS境界Evidenceへ引き継ぐ。

`w2-awop-05-01-p2-credential-boundary-recheck` の実差分（変更なし）、Summary、現行TypeScript対象10件のTest、全体Typecheck、対象Lintを確認し、内部再確認Taskを受入した。合成Environment allowlistとWorktree／Repository境界は成功したが、実Keychain、SSH agent、Git credential helper／storeのOS拒否境界は現在も未確認である。macOSは`RELEASE_BLOCKER`、非macOSは`UNSUPPORTED`として成功扱いにしない判定を再確認したため、正式P2は`BLOCKED`のまま維持する。

P2を未完了のまま放置しないため、`w2-awop-05-01-p2-os-credential-evidence` を追補Dispatchした。実Credential値を使わない一時Fixtureと利用可能なmacOS隔離機構でOS拒否境界を追加検証し、証明できない場合も`RELEASE_BLOCKER`／`UNSUPPORTED`を維持して、解除に必要なOS・署名・権限条件をSummaryへ具体化する。追補Evidenceが揃うまで正式P2の状態は`BLOCKED`とする。

追補attempt 1の実差分、Summary、11件のUnit／Integration Test、Spike結果を確認し、内部Taskを受入した。一時Keychain相当File、Git helper／store相当Fixture、SSH agent相当Endpointをcandidate sandboxから検証するProbeは追加されたが、現環境ではsandbox適用とSynthetic UNIX Endpoint準備が許可されず、OS強制拒否は証明できなかった。実Credential値・利用者Credential store・外部Serviceへ接続せず、出力へのCredential値・Helper到達marker・絶対Pathも抑止されている。Standalone結果は`PASS_WITH_BLOCKERS`、実OS Credential境界は`RELEASE_BLOCKER`のため、正式P2は`BLOCKED`を維持する。次の解除は、隔離Profile、Code Signing／entitlement、配布方式、権限、対象macOS／Node.js版を固定した承認済み検証環境でのみ実施する。

解除条件を具体化するため、受入Evidence支援Task `AWOP-05-01-P2-E1` をDispatchした。E1では実Credentialに接続せず、利用可能なmacOS隔離方式、署名／entitlement、対象版、Synthetic Fixture、拒否Evidence形式を比較し、次に準備すべき環境と実行Taskを確定する。E1の調査結果を受入するまで、正式P2は`BLOCKED`のままとする。

`w2-awop-05-01-p2-e1-credential-boundary-environment-research` のReport、Summary、実差分、受入条件を確認し、E1を受入した。現環境はNode.js 22／npm 10でRepository対応版外、Nodeの署名／Gatekeeper評価不成立、sandbox適用とSynthetic UNIX Endpoint準備不可、B-06未承認である。次の実行条件は、署名済みApp Sandbox Host、専用macOSユーザーまたは一時VM、Node.js 24系、4つのSynthetic拒否Check、秘密値を含めないSafe Evidence形式である。環境とB-06条件が準備されるまで、P2の正式状態は`BLOCKED`を維持し、同じ現環境でProbeを繰り返さない。

`w2-awop-05-01-p2-e2-supported-runtime-sandbox-recheck` のReport、Summary、実差分、受入条件を確認し、E2を受入した。Node.js 24.18.0／npm 11.16.0を明示選択しても、Path／Environmentと対象11 Testは成功した一方、合成Keychain相当File、Git helper／store相当Fixture、Synthetic SSH EndpointのOS境界はすべて`RELEASE_BLOCKER`となり、Node.js 22系に限定されない現Hostのsandbox・署名・Endpoint制約であることを確認した。正式P2のCredential受入条件は未充足のため、P2は`BLOCKED`のまま維持し、署名済みApp Sandbox Host、entitlement、専用macOSユーザーまたは一時VM、4つのSynthetic拒否Checkが揃うまで同じHostでProbeを再実行しない。

`w2-awop-05-01-p2-e3-temporary-sandbox-host-feasibility` のReport、Summary、実差分、Safe Evidenceを確認し、E3を受入した。Command Line Tools／Swift／SDK、ad-hoc署名、静的entitlement検証は成立したが、信頼済みCode Signing identityは0件で、ad-hoc App Sandbox Hostは起動abort、LaunchServices起動も失敗したため、child sandbox継承と4つのOS Credential境界拒否は未証明である。Temporary作成物はCleanup済みで、正式P2は`BLOCKED`／`RELEASE_BLOCKER`を維持する。次はB-06承認済みのTrusted署名、Host起動、専用Userまたは一時VM、child継承、4つのSynthetic拒否Evidenceが必要であり、現Hostで同じProbeを反復しない。

最終判定として、P2のSpikeは`DONE`とする。これはWorktree／Repository／Environment境界の成立、現環境でOS Credential境界を証明できなかった事実、安全停止、および`RELEASE_BLOCKER`の記録を完了した状態であり、Keychain、Git credential helper、Git credential store、SSH agentの隔離を証明済みとは扱わない。対象実機でのOS Credential拒否EvidenceはB-06承認後のAWOP-05-10へ引き継ぎ、Evidenceが揃うまでProduction Runnerは`DISABLED`のままとする。
