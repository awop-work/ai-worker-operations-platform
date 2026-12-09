# review-g2-runner-remaining-ci-imports-5375901 実行Summary

- Task: review-g2-runner-remaining-ci-imports-5375901
- Worker: slot-1
- Attempt: 973075b4-d7f4-4bf4-bc0a-253c6d047cb8
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-08T17:13:38.264Z

## 実行結果

固定Gitオブジェクト5375901について、CIから旧srcに到達する試験のうち、初期解析、Artifact秘密検査、Journal・再接続の3機能群を確認した。各群に対応するRust試験はあるが、CI対象全体のimport到達関係とケース単位の網羅比較は未完了のため、安全に一括撤去できると確定した群はない。

## 変更Path

- なし

## 検証

- git show 5375901:<対象ファイル> / git ls-tree -r --name-only 5375901 -- <対象範囲>: 固定版のCI入口、試験設定、代表的なTypeScript試験と対応するRust試験を静的に確認。チェックアウト、テスト実行、編集はしていない。
- git show HEAD:<指定された仕様文書>: 指定された要件、互換性台帳、機能一覧を参照。仕様側のHEADはRunnerの固定版と同時点であると確認していない。

## Findings

- 報告（未検証）: 観測・CI入口: .github/workflows/ci.ymlはRust workspace試験の後、npm run test:compile、unit、integrationを実行する。package.jsonのtest:compileはtsconfig.test.jsonでtests/**/*.tsをコンパイルし、tests/fixtures/run-unit-tests.tsはunit、finalizer、transportの試験を収集する。integrationはtests/integration直下と1階層下を収集し、CIは失敗・skipがゼロであることを要求する。したがって実行試験だけでなく、コンパイル対象に残るimportも撤去の障害になる。
- 報告（未検証）: 観測・初期解析: tests/unit/initial-analysis/static-code-graph.test.tsは旧src/initial-analysis/static-code-graph.jsをimportし、alias・型のみのimport、未解決呼出し、静的assetの範囲を検証する。tests/integration/awop-09-19-c26-initial-analysis-git.test.tsは旧解析、Journal、runtime等をimportし、Gitの固定内容、秘密・パス非露出、進捗送信を検証する。Rust側crates/awop-runner/src/analysis/git_snapshot.rsには対象path、asset非読込、不正tree、取消しの試験があり、legacy_typescript.rsにはbridge出力の検証試験がある。
- 報告（未検証）: 提案・初期解析: static-code-graphの旧実装向け試験は、保持対象のanalyzers/typescript/bridge.tsを直接検証する試験へ移し、旧Git統合試験の挙動をRust側とケース単位で照合した後、まとめて外す候補となる。現時点ではalias、型import、動的呼出し、秘密非露出、実Gitと送信を通した条件が新経路で全て検証される証拠を確認していない。bridge自体は撤去対象にしない。
- 報告（未検証）: 観測・Artifact秘密検査: tests/unit/awop-09-09-secret-scan-quarantine.test.tsは旧src/artifacts/artifact-secret-scanner.jsをimportし、検出・検査失敗・隔離失敗時に送信しないこと、例外内容を露出しないことを検証する。tests/unit/awop-09-09-secret-redaction-preview.test.tsは編集後の再検査やPEM除去を検証する。Rust側crates/awop-runner/src/artifacts/scan.rsには検出時にproofを出さない試験と隔離試験、quarantine.rsには保存snapshotの独立性を検証する試験がある。
- 報告（未検証）: 提案・Artifact: 隔離・送信・編集後再検査を一つの機能群として比較する。Rustの既存試験を確認した範囲では、旧試験の隔離保存失敗時の非送信、例外非露出、編集後の再検査を同じ条件で確認できておらず、一括撤去の安全性は未確定。
- 報告（未検証）: 観測・Journal／再接続: tests/unit/awop-05-06-operation-journal.test.tsは旧src/journal/operation-journal.jsをimportし、identity、restore generation、状態遷移を検証する。tests/unit/awop-05-09-reconnect-reconcile.test.tsは旧src/recoveryをimportし、未照合時の受領停止、古いsessionやGit不一致、照合後の再開を検証する。Rust側crates/awop-runner/src/recovery/reconnect.rsにはJournalのidle判定、再開identityの相関、再照合に関する試験がある。
- 報告（未検証）: 提案・Journal／再接続: requirements/10-deployment-and-quality.mdは再起動・切断・復元後の照合まで新規実行と外部書込みを停止するよう求め、docs/migrations/rust/compatibility-matrix.mdはJournal v1／Checkpoint v2の新旧読取と途中停止の照合を残すとしている。旧試験の受領フェンス、古いgeneration、永続形式の新旧読取がRustの実行経路で保たれることをケース単位で確認するまで、この群の一括撤去は保留する。

## Follow-up

- 固定版の全CI収集対象について、直接・間接importを機能群へ集約し、上記3群以外を含む到達関係を完成させる。
- 各候補の旧assertionをRust試験または保持するbridge試験へ対応付け、未確認条件を埋めてから撤去単位を確定する。
