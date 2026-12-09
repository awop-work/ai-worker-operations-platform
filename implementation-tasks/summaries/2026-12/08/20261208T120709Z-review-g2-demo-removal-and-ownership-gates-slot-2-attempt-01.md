# review-g2-demo-removal-and-ownership-gates 実行Summary

- Task: review-g2-demo-removal-and-ownership-gates
- Worker: slot-2
- Attempt: d266b1a9-89e3-4af5-a88c-dfab11097cb6
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T12:07:09.737Z

## 実行結果

3ゲートとも現時点では維持。Runner登録解除は旧ケースに対応する候補試験と個別成功記録が揃っているが、統合候補の必須CIでの非skip成功は未確認。Repository所有権も主要ケースの個別成功記録はあるが、一部の旧ケースとの対応と統合CIが未確定。DEMOは主要フローを対応付けたが、全条件と候補の実行証拠の照合は完了していない。

## 変更Path

- なし

## 検証

- 指定worktree、旧比較commit、候補ソース、CI定義、既存Summaryの読み取り: 基準worktreeのtreeはce546746。テスト実行、ファイル変更、外部接続は行っていない。

## Findings

- 報告（未検証）: 【Runner登録解除・維持】旧 tests/integration/runner-registration-removal.test.ts:114-160 の認証・CSRF・所有者拒否、複数Projectの失効は、候補 crates/awop-control-plane/tests/runner_session_http.rs:891-1005 の拒否後snapshot不変、対象の失効、別Runner保持に対応。旧:162-172の途中失敗rollbackと:196-211の接続競合も同試験が検証する。旧:213以降の再認証競合と新IDは同:1018-1097、旧:174-194の発行先行は同:2077-2175に対応する。既存Summary implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-10-R26/20261208T091950Z-coordinator-rust-browser-runner-removal.md は前2試験の実DB成功、同ディレクトリの20261208T104530Z-coordinator-rust-browser-removal-issuance-order.mdは発行側commitと解除待機の順序を確認した1件成功・skip 0を報告する。候補CIはrunner_session_httpのignored DB試験を選択するが、その統合候補での成功証拠は未確認。
- 報告（未検証）: 【Repository所有権・維持】旧 tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:792-907の同一identity競合・非開示、:909以降の連携中解除拒否と履歴は、候補 crates/awop-control-plane/src/browser_repository_ownership_test.rs:287-467の公開HTTP・DB assertionに対応。同:124-281は同一Projectへの再登録、監査順序、復元前Sessionの登録・解除拒否とDB・監査不変を確認する。旧:570-662、:1152-1210の旧identity正規化と衝突rollbackは crates/awop-control-plane/tests/database_contract.rs:9-193に対応。各試験の専用PostgreSQL成功は implementation-tasks/summaries/tickets/02-project-access/AWOP-02-09-R1/20261208T092302Z-coordinator-rust-repository-ownership-ci.md と AWOP-02-09/20261208T093544Z-coordinator-rust-repository-reregistration.md に記録される。
- 報告（未検証）: 【所有権の未確定条件】旧:664-790のRepository付きProject作成時の各初期行と監査失敗rollback、:1252以降のbranch確認失敗・成功の全入力、:1036-1150の旧内部経路におけるstale generation拒否監査との完全な対応は今回確定できなかった。現行公開HTTPは復元前Sessionを入口で拒否し監査を変更しないため、旧内部経路の拒否監査をそのまま同等と扱わない。候補の個別成功は統合候補の必須CI成功を意味しない。
- 報告（未検証）: 【DEMO・維持】旧 tests/integration/awop-11-02-c1-demo-fixture-regression.test.ts と同ディレクトリの demo-initial-analysis-flow.ts:157-167,301-315,439-575は固定synthetic source、DEMOとSTANDARD設定、CLI不在時の非作成、claim、draft、公開、別Projectの不変を検証する。候補 crates/awop-control-plane/tests/initial_analysis_demo_http.rs:81-86,145-175,246-262,353-398,437-549,553-616は同じsynthetic source、DEMO設定と管理者、CLI不在、claim、19 nodeのdraft、公開と独立Project不変に対応。STANDARD既定値は crates/awop-control-plane/tests/browser_auth_http.rs:5346付近に別途assertionがある。旧のcredential非開示など全条件と各試験の成功記録の対応は未確定。
- 報告（未検証）: 【実行証拠と境界】implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-08-C0/20261208T075645Z-coordinator-g1-pr-ci-timing.md はPR #182の成功したRust契約ジョブにsynthetic初期解析を含むと報告するが、今回の候補全体の実行結果ではない。候補の追加所有権・解除テストはテスト専用コードで、GitHub probeも試験時に差し替える。公開HTTP、DB mutation、Rust migrationは製品経路を通すが、この証拠だけで候補が稼働中または必須CIで成功済みとは言えない。現行CI定義には旧3ゲートが残っている。

## Follow-up

- 所有権の未照合ケースとDEMOのcredential非開示・STANDARD既定値について、既存の個別成功記録と正確なassertionを照合する。
- 登録解除・所有権の候補試験が統合候補の必須CIで非skip成功した証拠を確認してから、旧ゲートの撤去を判断する。広範な再実行は要求しない。
