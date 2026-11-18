# 入力検査の条件整理

- Worker: Coordinator
- Outcome: partial（直接反映。最終横断検証は未了）
- Execution Repository: control-plane, runner, protocol, web
- Updated At: 2026-11-07T23:27:12Z

Baseline DraftのProject・識別子・Version・作成者・内容、RunnerのGit操作報告の許可／必須フィールド、Protocolのブランチ名、Webの招待Tokenの検査を整理した。Runnerでは必須フィールドの一覧を許可判定と欠落判定で共有し、重複した列挙を除いた。判定順と拒否時のメッセージは維持した。

## 変更Path

- Control Plane: `src/control-server/persistence/baseline-draft-repository-mapping.ts`
- Runner: `src/repository/git-operation-report.ts`
- Protocol: `runner-api/task-checkpoint-receipt.ts`
- Web: `src/app/invite-acceptance/invite-acceptance-api.ts`

## 検証

- 対象テストはControl Plane 8件、Runner 7件、Protocol 4件、Web 11件が成功し、skipはなかった。
- 欠落項目、数値や文字列の境界、不正なブランチ名・Tokenなど計80ケースの変更前後の結果が一致した。Control PlaneとRunnerはProxyを使った読み取り順も比較した。
- 対象を含む型検査と、Control Plane／Webの変更箇所のLintが成功した。Protocolは候補の全体Buildを確認した。Runner／Webは対象テストのコンパイル、Control Planeは対象Probeの型検査を実施した。
- 4 Repositoryで検証時の入力と反映前のSourceを照合し、反映後のファイルが候補と一致した。`git diff --check`は成功した。

## Follow-up

- 実DB、実Git・Native、Browserと全体横断検証は、残るコード変更をまとめた後に実施する。ProtocolのConsumer側Buildも最終Snapshotで揃える。Hosted CIはGitHub Actions上の結果を使用する。
