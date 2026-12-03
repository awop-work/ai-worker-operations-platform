# review-snapshot-content-consumers-dec03 実行Summary

- Task: review-snapshot-content-consumers-dec03
- Worker: slot-1
- Attempt: 7fdd217c-be29-46c4-9da8-f434abb18ee5
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T17:02:49.424Z

## 実行結果

固定版の比較条件と配布版の Integration Confirmation 経路を照合した。旧 04-08-D2 の全アサートが配布版で検証済みとは確認できない。指定された読取範囲内では、WORKTREE manifest を旧比較関数に渡す実製品の呼出元を特定できなかった。

## 変更Path

- なし

## 検証

- git show 26d9455 および git show 81a55d6、指定範囲の git grep・rg: 固定コミットの実装と旧テスト、ローカルの parity 記録を読み取り照合。テストの実行はしていない。git は一時キャッシュ作成の警告を出したが、対象の内容は取得できた。

## Findings

- 報告（未検証）: 共通条件: 旧比較は Snapshot の snapshotId・projectId・repositoryId・baseCommitSha と対象を照合し、NFC 正規化してパス順に並べた path・mode・contentDigest の manifest を SHA-256 化する。Snapshot の contentIdentifier と算出 digest が等しければ matches=true、不一致なら false。識別情報の不一致や不正入力は例外で、boolean wrapper は false を返す。根拠: 26d9455 の src/control-server/workflow/verification-snapshot/verification-snapshot-content-contract.ts:258, :283, :305, :439, :485。
- 報告（未検証）: WORKTREE — 入力: commitSha なしの WORKTREE manifest。条件: 上記の Snapshot 識別情報と内容 digest の一致。結果: 比較結果に対象種別と期待・実際の digest を保持し、SHA は返さない。旧製品の関連経路として src/control-server/persistence/task-impact-workflow-mapping.ts:380 は現在の codeDigest と Snapshot を照合するが、その入力が WORKTREE manifest であることや旧比較関数の直接呼出しは、この範囲では確認できない。配布版の対応候補 crates/awop-control-plane/src/runner_workflow_verified_snapshot.rs:123 は評価結果の contentIdentifier と検証済み Impact の codeDigest を結び付けるが、WORKTREE manifest の同等比較の証明にはならない。
- 報告（未検証）: COMMIT — 入力: commitSha 必須の COMMIT manifest。条件: 共通の内容一致に加え、実製品の Integration 経路では integratedCommitSha と manifest の commitSha を結び付ける。結果: 旧比較は SHA を targetCommitSha として返すが、内容の等価性自体は SHA で決めない。旧製品の呼出元は 26d9455 の src/control-server/persistence/task-impact-workflow-mapping.ts:340, :535, :618。配布版は crates/awop-control-plane/src/browser_integration_confirm.rs:223, :277, :391 から crates/awop-control-plane/src/integration_evidence.rs:480, :565 へ進み、選択された証拠と manifest を検査する。
- 報告（未検証）: REMOTE — 入力: commitSha 必須の REMOTE manifest。条件: 共通の内容一致に加え、Integration 経路では remoteCommitSha と manifest の commitSha を結び付け、COMMIT・REMOTE の両 manifest と証拠 digest を確認する。結果: 条件を満たす証拠を確認し、不正または不一致は拒否する。旧製品の呼出元は 26d9455 の src/control-server/persistence/task-impact-workflow-mapping.ts:340, :627。配布版は crates/awop-control-plane/src/browser_integration_confirm.rs:223, :277, :391 と crates/awop-control-plane/src/integration_evidence.rs:572, :579。Rust は正規化後の両ファイル一覧も照合し、changeKind 付き形式も扱うため、旧公開関数と入出力が完全に同一とはいえない。
- 報告（未検証）: 旧 tests/unit/awop-04-08-d2-content-digest-comparison.test.ts:71, :96, :119, :138, :155, :170 の6件は、順序変更と再正規化、mode・file digest の変更、WORKTREE の返却構造、異なる SHA の Squash・Cherry-pick、内容不一致、Snapshot・repository 不一致と重複パス拒否を確認する。parity の docs/migrations/rust/2026-11-30-parity/legacy-tests.tsv:1346 は6件を個別突合待ちと記録している。case-behaviors.tsv:1335 の Protocol 部分比較は各アサート全体の同等性を意味しない。
- 報告（未検証）: 配布版の crates/awop-control-plane/src/integration_evidence.rs:625 は単一ファイルの旧形式・拡張形式、異なる integrated/remote SHA の SQUASH 成功、remote の file digest 改変拒否を検査する。native-test-registration.tsv:104 に成功記録がある。browser_integration_confirm.rs:502 は選択証拠と公開応答を単体で検査する。これらは WORKTREE 単独比較の返却値、2ファイルの順序反転・再正規化、mode 変更、CHERRY_PICK、Snapshot ID・repository 不一致、重複パスの旧アサートを網羅した証拠ではない。
- 報告（未検証）: 未解決の確認入力: 旧テストと同じ2ファイルの順序反転、片方の mode または file digest 変更、WORKTREE の commitSha なし、COMMIT の CHERRY_PICK、REMOTE の異なる SHA と内容不一致、異なる snapshotId・repositoryId、正規化後の重複パスを配布版の通常入口に与え、成功・拒否と公開結果を照合する必要がある。旧関数は不一致を matches=false で返し、配布版の確認経路は証拠を拒否するため、入口ごとの結果形式も区別して確認する。

## Follow-up

- WORKTREE manifest を旧比較関数に渡す通常の製品呼出元と配布版の対応入口を特定するには、今回の read_scope 外にある関連 workflow・cancel review の実装を調査範囲に追加する必要がある。
