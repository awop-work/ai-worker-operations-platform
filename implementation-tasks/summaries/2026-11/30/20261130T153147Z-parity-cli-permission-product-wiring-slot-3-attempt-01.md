# parity-cli-permission-product-wiring 実行Summary

- Task: parity-cli-permission-product-wiring
- Worker: slot-3
- Attempt: 2ca24761-8e8a-4c00-a062-340ca6501716
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T15:31:47.844Z

## 実行結果

旧実装とRustの主な境界を読み取ったが、権限取消し、未承認宛先、送信ファイル検査について、通常の製品呼出しを起点から実際の効果まで全数追跡できていない。したがって移植差分の確定には追加調査が必要。

## 変更Path

- なし

## 検証

- 指定されたRunner、Control Plane、要件の範囲内でrgと対象箇所の読み取り: 静的調査のみ。製品・試験・外部サービスへの変更やテスト実行はしていない。

## Findings

- 報告（未検証）: 観察: requirements/13-decisions.md:38 のA-22はProject単位のProvider／Adapter個別許可を設けず、Task権限、Repository Binding、送信範囲を確認し、未検査データと未許可のRepository由来Commandの通信を外部へ送らないと定める。旧Provider Permission契約をそのまま現行要件とみなすことはできない。
- 報告（未検証）: 観察: 旧Runnerの通常Workflow dispatchは src/runtime/task-workflow-dispatch.ts:24-47 で準備したCLI呼出しをTaskExecutionBoundaryへ渡す。src/execution/task-execution-gate-preparation.ts:131-175 はAI_CLIに対して旧Provider Permissionと取消し監視を準備し、同:258-278はegress policyをOS境界へ渡す。src/execution/task-execution.ts:294-307, 552-563は取消し通知後の停止と状態遷移を扱う。ただし、通常の製品入力がこの旧envelopeと監視portを供給することは今回確認できていない。旧契約の存在だけを通常の権限取消し動作の証拠とはできない。
- 報告（未検証）: 観察: Rustの crates/awop-runner/src/runtime/installed_vm_task.rs:178-198 は対象をREPOSITORY_COMMANDに限定し、providerPermissionEnvelopeを拒否する。同:458-473はnetworkDeviceCountを0としてrepository向けdeny policyをVM境界へ渡す。これは該当VM経路の制限を示すが、一般のAI CLI実行やTask権限取消しの対応動作を証明しない。
- 報告（未検証）: 観察: 旧Runnerの src/transport/transport-session.ts:738-787 はsendArtifactの認可後、scanner compositionがない場合に拒否し、scanと送信結果を確認する。src/runtime/remote-cancel-production-host.ts:803-829 はそのscannerとtransportを構成する。Rustの crates/awop-runner/src/runtime/installed_artifact.rs:285-330 はbodyとmetadataを検査・隔離し、成功した証明に基づいて送信する対応処理を持つ。ただし、そのRust構成を通常の配布Runtimeから呼ぶ経路は確認できていない。
- 報告（未検証）: 観察: 旧 src/runtime/cli-adapters/local-cli-adapter.ts:665-725 は会話CLIへ渡す直列化入力を秘密情報・ローカルPath候補について検査し、同:797-811は出力も検査する。Rustの crates/awop-runner/src/cli_adapters/mod.rs:269 と crates/awop-runner/src/conversation/data_policy.rs:373-402 に対応する出力検査がある。これはArtifactやCLIが自ら読み送信する任意ファイル全体の検査を証明するものではない。
- 報告（未検証）: 観察: 旧 src/security/egress-connection.ts とRust crates/awop-runner/src/security/egress_connection.rs は宛先判定処理を持つが、調査した範囲では通常の外部送信からそれらへ到達する呼出しを確認できなかった。関数の存在や単体試験のみを、未承認宛先への実通信が遮断される証拠とは扱えない。

## Follow-up

- 指定版の識別情報を確認したうえで、通常のTask権限取消しを発生させるControl Plane側からRunnerの実process停止までの経路を追跡する。
- 通常の外部送信とCLIが読むファイルの入口を特定し、旧実装の検査・宛先制限と配布Rustの実際の接続先を比較する。旧試験専用fixtureと製品構成を区別する。
- Rustのinstalled_artifactとWorkflow dispatchの配布Runtimeからの呼出し有無を確認し、未接続なら到達不能な実装として報告する。
