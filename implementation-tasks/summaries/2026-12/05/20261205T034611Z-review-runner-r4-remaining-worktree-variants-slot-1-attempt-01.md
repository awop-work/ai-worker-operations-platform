# review-runner-r4-remaining-worktree-variants 実行Summary

- Task: review-runner-r4-remaining-worktree-variants
- Worker: slot-1
- Attempt: e28cb26b-2c73-4818-99c9-84fe13cb9ac5
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T03:46:11.891Z

## 実行結果

静的調査では、旧Runnerは親のGit statusにサブモジュールが変更として現れないクリーンな入れ子構成や標準的な別名・別配置をcheckpoint観測できる一方、現在のRust実装は入れ子Gitlinkを一律拒否し、メタデータ位置を親Worktreeのmodules/<path>に固定している。実Gitによる配置別の再現と、旧Runnerの配布版に固定された正確なcommitの確認は行っていない。

## 変更Path

- なし

## 検証

- 読み取り専用のsource、Git履歴、作業ツリー差分の確認: Runner HEADは1699715a3367d5f2b5e7314d115b98911a1da718。旧TypeScript観測ファイルの最終変更commitは8b19f239580201c5b686fb65d7850c9439cbde6f。対象Rustファイルには未コミット変更がある。fixture作成、Git index変更、テスト実行はしていない。

## Findings

- 報告（未検証）: 観測事実: 旧観測は親Worktreeのporcelain statusとindexを取得し、statusに現れた各pathをhash-objectする（src/repository/task-worktree-git.ts:112、151、174、228）。したがって通常のクリーンな再帰初期化済みサブモジュールは、親statusに変更が現れず、他の観測条件も満たせばcheckpointを作成できる。旧観測は子メタデータの配置や名前を独自に検査しない。
- 報告（未検証）: 観測事実: 現在のRust作業ツリーでは、初期化済み子のindexまたはHEADにGitlinkが一つでもあると拒否する（crates/awop-runner/src/repository/system_worktree.rs:601-612）。これはクリーンな通常の入れ子構成も拒否する。子が未初期化・空であっても、子indexまたはHEADにGitlinkが存在すれば同じ拒否に当たる。
- 報告（未検証）: 観測事実: Gitのサブモジュール名は作業ツリー上のpathと異なり得る。現在のRustは名前を参照せず、親linked Worktreeのメタデータ配下のmodules/<gitlink path>を唯一の期待先とし、.gitファイルがそこを指すことを要求する（system_worktree.rs:537-564）。そのため、標準的なカスタム名や、所有境界内の別の標準配置でも実際のメタデータ位置がこの固定値と異なれば拒否する。入れ子では各親モジュールのメタデータ配下にさらにmodulesが置かれる配置も考慮が必要。
- 報告（未検証）: 観測事実: 通常のGit配置であることだけでは復旧を許可できない。外部メタデータ、alternates、commondir、worktree固有configやinclude／filter等は、既存の所有・設定境界を超えるか独立した検証が必要であり、現実装は複数を拒否する（system_worktree.rs:147-181、568-583）。任意の.git参照先や設定コマンドを信頼する根拠はない。
- 報告（未検証）: 観測事実: サブモジュールのHEAD不一致や追跡・未追跡の汚れが親statusに現れる場合、旧観測はそのディレクトリをhash-objectしようとするため、通常はcheckpoint観測に失敗する（task-worktree-git.ts:151-165、189-195）。ただしGit設定が変更を隠す場合はこの推論がそのまま成立しない。親の通常ファイルの変更は別途digestに含まれ得る。Rustは初期化済み子のHEAD一致と独立したクリーン状態を要求する（system_worktree.rs:537、583-628）。
- 報告（未検証）: 提案: 最小の互換拡張は、各親のindexとHEADの一致したGitlinkについて、所有が証明されたメタデータ領域内の実際の標準配置を安全に解決し、既存の隔離観測を再帰適用すること。各階層でpath・メタデータ・HEAD・index・内容を検査し、復旧直前に再検査する。名前とpathの対応の信頼できる導出方法、所有境界、設定差による旧statusとの等価性が証明できない場合は拒否を維持する。現行の親観測と再検査の根拠はsystem_worktree.rs:378-396、420-427、684-708。
- 報告（未検証）: 提案: 共通Git fixture matrixは、標準名とpathに対するカスタム名、1段・2段以上の再帰、各階層の標準メタデータ配置、未初期化／空／初期化済み、クリーン／HEAD不一致／index変更／追跡変更／未追跡を組み合わせる。旧観測の成功・status・digestとRust観測を比較し、観測後の各階層のmarker、index、HEAD、内容の変更による再検査拒否も確認する。外部メタデータやalternatesは境界外の否定例として扱い、Git設定で変更が隠れる場合は別条件として旧観測と安全な拒否を比較する。
- 報告（未検証）: 未解決: 対象資料は旧Runnerの配布版に固定された正確なcommitを特定していない。8b19f239は対象ファイルの最終変更commitであり、配布版のpinの証明ではない。実行禁止のため、配置ごとのGitの実際のstatusや旧・新digest一致は静的推論にとどまる。要件は安全な照合後の新Execution再開を求める（requirements/05-local-runner.md:92-119、対象Ticketの目的・受け入れ条件）。

## Follow-up

- 旧配布Runnerの固定commitを示す資料を提示し、必要なら対象read scopeへ追加する。
- 実装担当が許可された環境で共通fixture matrixを実行し、名前からメタデータへの安全な対応と再帰再検査を検証する。
