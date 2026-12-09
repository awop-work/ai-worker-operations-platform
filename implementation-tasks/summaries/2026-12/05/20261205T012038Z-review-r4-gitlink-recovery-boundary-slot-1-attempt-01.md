# review-r4-gitlink-recovery-boundary 実行Summary

- Task: review-r4-gitlink-recovery-boundary
- Worker: slot-1
- Attempt: 95c09169-e874-4403-a11c-cbfb839fcee6
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T01:20:38.137Z

## 実行結果

旧観測契約と現行の一律拒否をコード上で照合した。旧契約では変更として出力されないGitlinkを含むCheckpointを生成できる一方、現行の旧Worktree観測はindex内のGitlinkを一律に拒否する。各状態での実Gitの出力と受入可否は、読み取り専用の制約下では実測していない。

## 変更Path

- なし

## 検証

- git show 84ab9b8:src/repository/task-worktree-git.ts: 旧観測のstatus、index、変更パスのハッシュ処理を確認した。
- 指定された要件、Ticket、Runnerのread scopeの関連コードを読み取り: 現行の隔離Git、再接続時の照合、Gitlink拒否を確認した。テストや実Worktreeの作成・変更は行っていない。

## Findings

- 報告（未検証）: 観測事実: 84ab9b8のsrc/repository/task-worktree-git.ts:174-197、228-237は通常のporcelain statusと全indexをdigestに含め、statusに現れた各パスをhash-objectする。Gitlink自体を一律拒否しない。したがって、未初期化または初期化済みでGitlinkがstatusに現れない場合、他の条件が正常なら旧Checkpointを生成できる。初期化済みの場合、サブモジュールの状態やローカル設定がstatusに影響するため、常に安全または常に受入可能とはいえない。
- 報告（未検証）: 観測事実: Gitlinkの変更がstatusに現れると、旧実装はそのパスもhash-objectに渡す。通常のサブモジュールディレクトリはファイルとしてハッシュできないため、そのようなステージ済み変更や内部変更は旧観測が失敗する。ただし削除フラグ付きでハッシュが失敗した場合はMISSINGとして扱うため、ステージ済み変更をすべて失敗と断定できない。具体的なstatus出力と削除・型変更の結果は未実測。
- 報告（未検証）: 観測事実: crates/awop-runner/src/repository/system_worktree.rs:350-435はindexを隔離環境にコピーし、statusに--ignore-submodules=allを指定した上で、ls-filesの160000エントリをWorktreeConflictとして一律拒否する。旧Checkpointを生成できた未初期化・変更のない初期化済みGitlinkも、現行経路では拒否される。
- 報告（未検証）: 観測事実: src/recovery/reconnect-reconcile-evidence.ts:144-149、185-196とsrc/recovery/reconnect-reconcile.ts:308-335は既知のGit状態とHEAD・branch・worktree・status・digestの一致を要求する。requirements/05-local-runner.md:119-125と対象Ticket:31-40は安全な照合後の再開を要求する。Gitlink拒否の解除だけでは、隔離statusが隠すサブモジュールの変更を検出できない。
- 報告（未検証）: 提案: 局所修正は旧Worktree再取得の隔離観測に限定し、少なくとも実体が存在しない、または安全に未初期化と確認できるGitlinkだけを候補とする。旧形式のstatusとindexを使うdigest互換性を保ち、Checkpointとの完全一致、既存の認可済みWorktree・HEAD・indexの再確認を維持する。初期化済み、非空・不明な実体、変更されたGitlink、競合や判定不能な状態は、安全な独立観測を設計できるまで停止する。サブモジュール設定や外部プロセスを信頼して実行しない。
- 報告（未検証）: 提案する回帰項目: 未初期化Gitlinkの旧Checkpoint一致と不一致、通常ファイルのdirty併存、初期化済みのclean・HEAD変更・内部変更・未追跡、Gitlinkの追加・更新・削除・型変更・競合、サブモジュール無視設定、観測中のindex・HEAD・パス差し替え、および既存のidentity・session・journal停止条件。実Git fixtureで旧観測と隔離観測のstatusとdigestを比較する必要がある。

## Follow-up

- 実Gitによる状態別の受入可否と、未初期化を安全に識別する具体的な方法を、別途許可された隔離fixtureで検証する。
