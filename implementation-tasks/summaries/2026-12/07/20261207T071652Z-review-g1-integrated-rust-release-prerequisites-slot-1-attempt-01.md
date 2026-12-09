# review-g1-integrated-rust-release-prerequisites 実行Summary

- Task: review-g1-integrated-rust-release-prerequisites
- Worker: slot-1
- Attempt: 9839c31c-22c8-4d5c-8728-93d92bd08b7a
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-07T07:16:52.993Z

## 実行結果

指定範囲を読み取り専用で照合した。現行RunnerのRust版は0.2.0で、Stagingで使用した0.2.4とは区別が必要。両Rust候補のProtocol固定先は一致するが、候補Commit、Runnerのpackage.json版、実際のCI成果物と署名状態は指定範囲から確定できない。Control PlaneにはLinux成果物の包装・CI検証がある一方、指定されたStaging serviceはNodeを起動しており、Rust候補のVPS切替手順は確認できなかった。

## 変更Path

- なし

## 検証

- 指定された要件、Summary、Cargo定義・lock、Runner配布スクリプト・workflow、Control Plane包装コード・CI・Staging構成の静的確認: 実施。ビルド、テスト、CI起動、署名、外部接続、VPS操作は契約に従い未実施。

## Findings

- 報告（未検証）: 観測: R36 SummaryはStaging使用版をRunner 0.2.4、ソースf2165f7、Control Plane 80a6048と記録し、統合候補の署名済みRunnerによる一般Task実行は未確認としている。これらは現行候補の固定Commitや署名済み成果物を証明しない。根拠: spec/implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-10-R36/20261207T070908Z-coordinator-deployed-preparation-integration.md。
- 報告（未検証）: 観測: runner/crates/awop-runner/Cargo.tomlとrunner/Cargo.lockの現行版は0.2.0。runner/scripts/runner-release.shとrunner/.github/workflows/runner-release.ymlはpackage.json版とCargo版の一致を要求し、workflowは入力版とも照合する。package.jsonは指定読取範囲外のため現行値と一致は未確認。配布候補の版を決め、両者と入力を揃える必要がある。
- 報告（未検証）: 観測: RunnerとControl PlaneのCargo.tomlおよびCargo.lockはいずれもProtocolをc0fc610e8af889464bf0ee57324ffeb65b0a00d8に固定し、lock上のProtocol版は0.0.0。Runner ManifestのprotocolVersionだけでは固定Commitを識別できない。R38の未署名0.2.3はローカルProtocol候補9211f9bでビルドされたため、現行固定先による署名候補の証拠として流用できない。根拠: 両RepositoryのCargo.lock、runner/crates/awop-runner/Cargo.toml、control-plane/crates/awop-control-plane/Cargo.toml、specのR38 Summary。
- 報告（未検証）: 観測: Runner配布workflowは手動実行、macOS 26 ARM64のself-hosted環境、固定Rust toolchain、Protocolのread-only Deploy Keyを要する。locked release build、型検査・build、固定Node 24.22.3 archiveのSHA-256照合、未署名Bundle検証、署名・公証、signed distributionとDMGの検証を行い、DMGとSHA-256を7日間のhandoff artifactとして保存する。署名入力はKeychain上のDeveloper ID Application identity、notarytool profile、provisioning profileの指定である。根拠: runner/.github/workflows/runner-release.yml、runner/README.md。
- 報告（未検証）: 観測: runner/crates/awop-runner-release/src/verify.rsのManifest検査は版、platform、Node固定値、Protocol revision、署名・公証の宣言などを照合するが、signed layoutの検査単独では署名や公証の信頼を確立しない。実際の署名・公証とDMG検証は配布ジョブで確認する必要がある。
- 報告（未検証）: 観測: Control Planeのawop-package-releaseはLinux x86_64上で実行し、amd64 ELFのawop-control-planeとawop-db、README、Migration SQLとlock、実行バイナリのroute inventoryと一致するoperations.jsonを包装する。RELEASE-MANIFEST.jsonにはtarget、Protocol revision、Cargo.lockのSHA-256、各ファイルのchecksumを記録し、application.tar.gzとそのSHA-256を生成する。Manifest自体にはソースCommitの項目がないため、候補Commitと成果物digestの対応を別途記録する必要がある。根拠: control-plane/crates/awop-control-plane/src/bin/awop-package-release.rs。
- 報告（未検証）: 観測: control-plane/.github/workflows/ci.ymlはlocked Rust build、Linux x64での2回の包装結果比較とarchive checksum検証、隔離PostgreSQLへのMigration適用とDB契約試験を定義する。この指定範囲ではLinux archiveの公開・handoff設定は確認できない。R36は隔離DBで81件適用済みと記録するが、現行候補の配布ジョブ結果や対象DBのMigration状態を証明しない。
- 報告（未検証）: 観測: control-plane/deployment/staging/systemd/awop-control-plane.serviceはNodeのNext.jsを起動しており、Rust serverまたはawop-dbの起動・Migration切替を定義していない。既存構成だけからRust VPS候補の切替完了や適用順を断定できない。要件は公開API・永続形式の維持と、状態変更Controllerを一台だけActiveにすることを求める。根拠: spec/requirements/10-deployment-and-quality.md。
- 報告（未検証）: 提案: ローカルで先行する確認は、候補の正確なCommitと未Commit差分、Runnerのpackage/Cargo版・workflow入力、両Protocol固定値、Control PlaneのMigration一覧と配布Manifest入力の対応を確定すること。実行を許可された後に各候補の既存CIを通し、その結果と成果物digestを候補Commitに結び付ける。署名・公証、実際のDMG信頼検証、対象環境でのMigration互換・Staging受入は、それぞれ必要な配布ジョブまたは対象環境で確認する。

## Follow-up

- 現行のRunner・Control Plane候補の正確なCommitと未Commit差分、Runnerのpackage.json版を確認できる範囲を指定する。
- Control PlaneのRust配布・Migration適用・VPS切替の正本手順と、対象候補に対応するCI成果物の参照先を提示する。指定範囲には実際の配布成果物やジョブ実行結果が含まれていない。
