# migration-source-verdict-049 実行Summary

- Task: migration-source-verdict-049
- Worker: slot-1
- Attempt: d5faa645-bd1e-4179-aa78-6a0c70d1b21a
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T16:00:02.688Z

## 実行結果

固定版 26d9455 と 81a55d6 のソースを読み取り専用で比較した。15ファイルすべてについて対応候補を特定したが、各分岐と失敗時の副作用を網羅した照合には至っていないため、判定を保留とした。配布版の Browser route、Runner route、復旧 worker は通常起動に接続されている。

## 変更Path

- なし

## 検証

- git cat-file -e 26d9455^{commit} && git cat-file -e 81a55d6^{commit}: 両固定版の commit を確認。Git は一時キャッシュを作成できない警告を出したが、読み取りコマンドは実行できた。
- git show / git grep / git ls-tree: 指定固定版の旧ソース、配布 Rust ソースおよび呼出元を部分的に調査。テスト実行やファイル変更は行っていない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/control-server/workflow/finalizer/finalizer-active-execution-read.ts:115 | 配布:crates/awop-control-plane/src/runner_finalizer_automatic.rs:289、crates/awop-control-plane/src/browser_finalizer_read.rs:198 | 旧版は project・task・repository・generation と STARTING/RUNNING を照合し、Browser 状態も組み立てる。配布版に実行照合と Browser 読取があるが、WAITING の扱いと旧 Browser の全 checkpoint・状態分岐の同等性には各 SQL と結果投影の詳細比較が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/control-server/workflow/finalizer/finalizer-automatic-continuation.ts:262 | 配布:crates/awop-control-plane/src/runner_workflow_finalizer_recovery.rs:121、crates/awop-control-plane/src/runner_workflow_finalizer_queue.rs:202 | 旧版は保存 continuation を検証し、trigger と production composition が使用する。配布版は旧 continuation の identity・digest・accepted verification を確認して復旧するが、旧 parser の閉じたフィールド・JSON 制限を旧データの全経路で同等に適用するかは未確認。
- 報告（未検証）: 3 | 保留 | 旧:src/control-server/workflow/finalizer/finalizer-automatic-trigger.ts:265 | 配布:crates/awop-control-plane/src/runner_finalizer_automatic.rs:224、crates/awop-control-plane/src/runner_workflow_finalizer_recovery.rs:247 | 配布版は受理済み validation/evaluator ID、stage identity、設定と実行を照合し、自動実行を開始する。旧 trigger の拒否分類、snapshot 不在時の副作用と continuation 再開の全分岐の比較が必要。Runner route と復旧 worker の接続は runner_session.rs:32、main.rs:311 で確認した。
- 報告（未検証）: 4 | 保留 | 旧:src/control-server/workflow/finalizer/finalizer-browser-contract.ts:249 | 配布:crates/awop-control-plane/src/browser_finalizer_read.rs:198、crates/awop-control-plane/src/browser_finalizer_start.rs:74 | 旧版は Browser view の検証と開始順序・version 判定を持つ。配布版に read と開始 precondition があり http.rs:171 から route が接続されるが、無効 view、実行中、safe stop の各応答と状態遷移の比較が必要。
- 報告（未検証）: 5 | 保留 | 旧:src/control-server/workflow/finalizer/finalizer-commit-command-contract.ts:414 | 配布:crates/awop-control-plane/src/runner_finalizer_automatic.rs:437、crates/awop-control-plane/src/runner_workflow_finalizer_queue.rs:317 | 旧版は設定・snapshot・worktree を検証して Commit command と digest を作る。配布版に Commit 入力検証と queue 作成があるが、manual 経路、identity 不一致、自動無効時の結果および digest の互換性は未照合。
- 報告（未検証）: 6 | 保留 | 旧:src/control-server/workflow/finalizer/finalizer-commit-result-reconcile.ts:461 | 配布:crates/awop-control-plane/src/runner_finalizer_queue.rs:366、crates/awop-control-plane/src/runner_workflow_finalizer_recovery.rs:146 | 旧版は Commit result の検証・照合、重複分類、reconciliation 要求を持つ。配布版は command に対する result の解析と保存後の復旧を行うが、失敗・unknown・重複競合時の分類と副作用の対応を確認する必要がある。
- 報告（未検証）: 7 | 保留 | 旧:src/control-server/workflow/finalizer/finalizer-production-composition.ts:620 | 配布:crates/awop-control-plane/src/http.rs:171、crates/awop-control-plane/src/runner_session.rs:32、crates/awop-control-plane/src/main.rs:311 | 旧版は設定読取、安全境界、transaction、manual・automatic 処理を組み合わせ、拒否時に rollback する。配布版は Browser route、Runner 処理、復旧 worker を通常起動に接続するが、旧 composition の各拒否時 rollback・監査副作用と全公開入口の対応は未確認。
- 報告（未検証）: 8 | 保留 | 旧:src/control-server/workflow/finalizer/finalizer-project-settings-read.ts:94 | 配布:crates/awop-control-plane/src/runner_finalizer_automatic.rs:277、crates/awop-control-plane/src/runner_workflow_finalizer_queue.rs:432 | 配布版の自動 Commit は project_automation_settings の automatic_commit・project_kind・version を読む。旧版の設定全項目、DEMO の扱い、Push／Draft PR の設定変更時および設定欠損時の挙動を比較する必要がある。
- 報告（未検証）: 9 | 保留 | 旧:src/control-server/workflow/finalizer/finalizer-push-pr-result-reconcile.ts:622 | 配布:crates/awop-control-plane/src/runner_finalizer_queue.rs:366、crates/awop-control-plane/src/runner_workflow_finalizer_recovery.rs:146 | 旧版は Push／Draft PR ごとに result 照合、projection、reconciliation 要求、重複分類を提供する。配布版に result 保存・command 対応検証があるが、remote identity 不一致、通知喪失、競合時の各結果と後続操作への影響は未照合。
- 報告（未検証）: 10 | 保留 | 旧:src/control-server/workflow/finalizer/finalizer-push-pr-sequencing-contract.ts:493 | 配布:crates/awop-control-plane/src/runner_workflow_finalizer_queue.rs:432、crates/awop-control-plane/src/browser_finalizer_start.rs:212 | 旧版は完了 Commit を Push の前提とし、完了 Push を Draft PR の前提として command を生成する。配布版にも後続段階の進行と Browser predecessor 読取があるが、snapshot identity、commit SHA、設定無効と拒否時の全分岐を比較する必要がある。
- 報告（未検証）: 11 | 保留 | 旧:src/control-server/workflow/finalizer/finalizer-safety-audit.ts:280 | 配布:crates/awop-control-plane/src/runner_finalizer_automatic.rs:534、crates/awop-control-plane/src/runner_workflow_finalizer_observation.rs:36 | 旧版は force push／merge 拒否、remote result 検証、監査境界を実装する。配布版に follow-up 入力検証と observation 記録はあるが、各禁止操作、remote 失敗・不明時および監査 append 失敗時の副作用が同等かを確認できていない。
- 報告（未検証）: 12 | 保留 | 旧:src/control-server/workflow/finalizer/finalizer-settings-execution.ts:357 | 配布:crates/awop-control-plane/src/runner_finalizer_automatic.rs:277、crates/awop-control-plane/src/browser_finalizer_start.rs:296 | 旧版は設定と active execution の読取を command 生成・安全境界に結合する。配布版に automatic と Browser 開始の各経路があるが、手動／自動の全操作で同じ設定・実行境界を保つか、読取失敗時の副作用を確認する必要がある。
- 報告（未検証）: 13 | 保留 | 旧:src/control-server/workflow/finalizer/remote-branch-syntax.ts:1 | 配布:crates/awop-control-plane/src/runner_remote_cancel_claim.rs:149、crates/awop-control-plane/src/runner_remote_cancel_result.rs:374 | 旧版は ASCII の branch 文字集合、最大長、連続ドット・スラッシュ、末尾ドット・.lock を拒否する。配布側の transport は protocol parser を呼ぶが、その parser の実装は指定された control-plane 読取範囲外であり、同一の構文検証があるか判断できない。固定 protocol の対応ソースが必要。
- 報告（未検証）: 14 | 保留 | 旧:src/control-server/workflow/finalizer/remote-cancel-close-delete-contract.ts:114 | 配布:crates/awop-control-plane/src/runner_remote_cancel_claim.rs:69、crates/awop-control-plane/src/runner_remote_cancel_result.rs:297、crates/awop-control-plane/src/runner_remote_cancel_terminal.rs:18 | 旧 contract は Close／Delete の状態、観測、重複・順序違反・認証失効等の分類と reservation 保持を定義する。配布版には handoff・結果・terminal の実装があるが、各分類および予約保持の同等性は未照合。
- 報告（未検証）: 15 | 保留 | 旧:src/control-server/workflow/finalizer/remote-cancel-close-delete-dispatch.ts:38 | 配布:crates/awop-control-plane/src/runner_remote_cancel_claim.rs:69、crates/awop-control-plane/src/runner_remote_cancel_recovery.rs:18 | 旧版は計画された command のみ発行し、永続版は version を確認して状態を保存してから送る。配布版は Close の先行証拠を条件に claim し復旧 worker が通常起動するが、送信失敗・再試行時の operation ID と保存順序の同等性、および旧 dispatch の本番呼出元の有無は未確認。

## Follow-up

- 各保留項目について、指定2固定版の呼出元から永続化・失敗時の副作用まで追加照合する。
- 13の構文検証を確定するには、配布版が固定参照する protocol の該当 parser を読むための対象・読取範囲の指定が必要。
