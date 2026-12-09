# G1 M0以後の配布元コミットの追跡

- Worker: Coordinator
- Attempt: 5リポジトリの固定配布元と変更台帳の照合
- Outcome: `completed`
- Execution Repository: `spec`、`control-plane`、`runner`、`protocol`、`web`
- Updated At: 2026-12-08T03:58:19Z

## 実行結果

M0のソース基準から、現行Stagingと署名済みRunnerに使った配布元まで、各リポジトリの第一親のコミット34件を照合した。今回の範囲のコミットに、対応する作業が台帳に見つからないものは0件だった。

| リポジトリ | 基準と配布元 | 第一親の件数 | 変更台帳との対応 |
| --- | --- | ---: | --- |
| Control Plane | `26d9455` → `ecd2b5c7` | 9 | PR #171〜#178、#180。#181は配布版以降の検証差分として別に記録 |
| Runner | `84ab9b8` → `5375901` | 7 | PR #69〜#75。0.2.7は配布元のtree `0b07d9d` と一致する候補 `c2bf309` で照合 |
| Protocol | `296bd65` → `c0fc610` | 3 | PR #22〜#24。共通契約、Finalizer復旧、Runner受付準備 |
| Web | `08b9f11` → `68adf446` | 3 | PR #56〜#58。依存固定とStaging通知 |
| 中央 | `c4d13d8` → `68291e3` | 12 | PR #260〜#268、Staging先行配布用の `c5043cd6`、Summary整理2件 |

## 変更Path

- `docs/migrations/rust/compatibility-matrix.md`

## 検証

- `git log --first-parent` と `git rev-list --count --first-parent` で固定した範囲を照合した。旧ProtocolのSchemaと共有fixtureはPR #22の作業と紐付けた。中央の先行配布経路は後続PR #263で手動配布用の入口を除去し、配布元 `68291e3` が通知元リポジトリとSHAを求めることを確認した。
- 現行版の配布・導入と個別試験は既存記録を使った。 [配布・導入版の棚卸し](../../tickets/10-deployment-and-quality/AWOP-10-02/20261207T223344Z-coordinator-current-release-inventory.md) · [Runner 0.2.7の導入](../../tickets/09-interface-and-artifacts/AWOP-09-19-C26/20261208T021952Z-coordinator-staging-project-analysis-retry.md)

## Findings

- 件数は配布元に到達する第一親のコミット数。内容を分割した個別変更の件数や、全試験を完了した件数とは異なる。PR #181は配布済みサービス本体へ含めず、CIの検証差分として扱う。

## Follow-up

- 既存試験で確認した経路と実機で未確認の経路は、引き続きG1の互換性台帳で追跡する。
