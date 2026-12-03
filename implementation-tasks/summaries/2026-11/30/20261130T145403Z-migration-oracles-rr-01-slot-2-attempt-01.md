# migration-oracles-rr-01 実行Summary

- Task: migration-oracles-rr-01
- Worker: slot-2
- Attempt: 64090a12-d94b-41f0-84c1-17df5d17124d
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T14:54:03.951Z

## 実行結果

両指定コミットの存在を確認し、一部の旧期待値とRust実装を調査した。全67宣言の照合は完了していないため、移植の同等性や欠落について全体的な結論は出せない。

## 変更Path

- なし

## 検証

- git cat-file -t 84ab9b8; git cat-file -t f25d5bc: 両方ともcommitとして存在する。Gitは一時キャッシュを作成できない警告を出したが、読み取りは成功した。

## Findings

- 報告（未検証）: ID=2955 | 挙動=未確定 | 試験=一部 | 旧=tests/integration/awop-04-13-host-checkpoint.test.ts:90-128 は契約の保存、停止結果との関連付け、再起動後の再生、変更されたWorktreeや改ざんされた保存値の拒否を検証する | 新=f25d5bc:crates/awop-runner/src/runtime/lease_checkpoint.rs:198-243 は所有権・Worktree・Journalを確認し、保存後の読戻し一致を要求する。旧の停止結果再生までの同等性は未照合 | 検査=f25d5bc:crates/awop-runner/src/runtime/lease_checkpoint.rs:447-457 は承認契約と保存後の再保存拒否をassertするが、旧宣言の全分岐に対応する試験の探索は未完了
- 報告（未検証）: ID=2958 | 挙動=未確定 | 試験=未確定 | 旧=tests/integration/awop-04-13-initial-impact-supervisor.test.ts:10-19 はread-only起動引数と結果ファイルを使い、正常時のowner・参照を確認し、nonce・reference・symlink異常を拒否する | 新=配布版Rustの通常入口と対応実装は未照合 | 検査=Rust試験および共有fixtureの対応は未探索

## Follow-up

- 残る65監査IDについて、旧assert、f25d5bcの通常入口に接続された実装、Rust試験・共有fixtureを個別に照合する必要がある。
