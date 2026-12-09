# review-g1-normal-provider-release-gaps 実行Summary

- Task: review-g1-normal-provider-release-gaps
- Worker: slot-2
- Attempt: 5d640198-ef3a-4303-86cc-fc564b367a7c
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-08T01:01:04.854Z

## 実行結果

70cb1faの指定範囲と要件を照合した。試験用VMは通信装置を持たないRepository Command専用で、一般TaskのProvider通信とRepository Command通信を独立に強制する実装・実接続証拠は確認できない。初回解析からProviderへの経路は指定読取範囲だけでは最後まで追跡できなかった。

## 変更Path

- なし

## 検証

- git cat-file -e 70cb1fa^{commit}、git grep、git show: 登録先に固定コミットがないことを確認し、指定された既存作業ツリーのGitオブジェクトから70cb1faの指定範囲を読み取った。試験起動や外部接続は行っていない。

## Findings

- 報告（未検証）: 観測事実: requirements/05-local-runner.md:145、161はRepository由来Commandの通信を既定拒否とし、OwnerがRepositoryごとに宛先と用途を許可できること、認証済みCLIのProvider通信をその許可と混同しないことを求める。Project単位のProvider許可は要求していない。
- 報告（未検証）: 観測事実: 70cb1faのcrates/awop-runner/src/runtime/installed_vm_task.rs:478、815-816は試験用REPOSITORY_COMMANDに限定し、Provider permission envelopeを拒否、networkDeviceCountを0、Repository egressを空の許可リストで構築する。crates/awop-runner/src/security/vm_boundary.rs:261-281も同じTask種別、Repository channel、既定拒否、空リストを要求する。これは全通信拒否の試験境界であり、Repositoryの選択的許可やProviderの許可経路ではない。
- 報告（未検証）: 観測事実: crates/awop-runner/src/cli_adapters/mod.rs:97-110、189、477-545では通常会話のsessionとProvider readinessを確認し、固定検索パスのCodexまたはClaude CLIをprocess_ioで起動する。指定範囲内ではこの起動にegress policyまたはVM境界を接続する呼び出しは確認できない。認証済みCLIの起動と出力検査は再利用候補だが、Task内の通信分離を証明しない。
- 報告（未検証）: 観測事実: crates/awop-runner/src/runtime/initial_analysis.rs:50-87、289-319は承認済み解析bridgeと任意のsupervisorをHandlerに渡す。初期値はsupervisorなしであり、この範囲だけでは実際にProviderへ至る呼び出しや通信境界を特定できない。通常会話と初回解析が同一方式でProviderに接続すると断定できない。
- 報告（未検証）: 観測事実: crates/awop-runner/src/security/egress.rs:5-7、85-106、137-169にはProviderとRepositoryのchannel、origin許可判定があり、egress_connection.rs:121以降には接続前判定と解決結果を扱う部品がある。これらはpolicy判断の再利用候補だが、指定されたCLI・VM実行経路からProvider channelへの接続は確認できず、判定部品だけで任意の子ProcessのOSレベル通信を強制できる証拠はない。
- 報告（未検証）: 観測事実: docs/adr/0003-local-runner-safety-boundary.md:49、104-105、180-182およびAWOP-05-11-C6-R10-vm-production-boundary-bridge.md:42、134は、Provider許可通信、対象OS・権限での分離と実接続を未証明とし、通常installed serviceとAI_CLIを無効のままとする。試験専用Transportの受入は一般提供の証明ではない。
- 報告（未検証）: 提案: 対象macOS・権限ごとの隔離された一般Taskで、認証済みCLIの許可Provider接続成功と許可外Provider接続拒否を確認する。同じTaskのRepository Commandと子・孫Processからは、Repository許可なしでProvider宛先を含む外部、localhost、LAN、link-localへの接続を拒否する。次にRepository用途別の明示許可先へのIPv4・IPv6実接続成功と、それ以外のorigin・用途、DNS解決後の禁止アドレスへの拒否を確認する。各拒否はOS境界で実接続が成立しないことを確認し、policy判定だけを成功証拠にしない。
- 報告（未検証）: 提案: Provider許可の追加・削除がRepository Commandの許可を変えず、Repository許可の追加・削除がProvider通信を変えないことを同一隔離環境で交差確認する。境界の構築失敗や検証不能時は一般TaskをDISABLEDに保つ。Resource、Credential、Process、File隔離もADRの別途必要なRelease Gateとして残る。

## Follow-up

- 初回解析の実Provider経路を確定するには、指定範囲外のanalysis/initial_impact.rs、analysis/handler.rsおよびその呼び出し元を読むための明示的な読取範囲追加が必要。
