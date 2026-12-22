# AWOP 要件の目次

**第2リリース** [公開条件](./11-release-plan.md)・[受け入れシナリオ](./12-acceptance-scenarios.md)・[決定事項と未決の詳細](./13-decisions.md)・[第1リリースの要件](./versions/v1/requirements-draft.md)・[要件書 v2](./versions/v2/README.md)

## ドキュメント構成

| 文書 | 収録範囲 | 主な図 |
| --- | --- | --- |
| [01 サービス概要とシステム境界](./01-overview.md) | 1〜3章 | [システム構成](./diagrams/01-overview-01.svg) |
| [Coordinator／Worker構成](./coordinator-worker-architecture.md) | AWOP製品の横断的な実行構成 | [Coordinator／Worker構成](./coordinator-worker-architecture.md) |
| [02 Project、認証、権限](./02-project-access.md) | 4章 | [招待からProject参加まで](./diagrams/02-project-access-01.svg) |
| [03 用語、Request、Task Contract](./03-request-contract.md) | 5〜6章 | [RequestからTask作成まで](./diagrams/03-request-contract-01.svg) |
| [04 開発Workflow](./04-workflow.md) | 7章 | [開発フロー](./diagrams/04-workflow-01.svg) |
| [05 Local Runner](./05-local-runner.md) | 8章 | [通信断から再開まで](./diagrams/05-local-runner-01.svg) |
| [06 Task受領とTask Group](./06-task-assignment.md) | 9章 | [Task受領フロー](./diagrams/06-task-assignment-01.svg) |
| [07 競合、範囲変更、Human Gate](./07-conflict-and-gates.md) | 10〜12章 | [競合判定](./diagrams/07-conflict-and-gates-01.svg)、[Cancel](./diagrams/07-conflict-and-gates-02.svg) |
| [08 MapとRepository解析](./08-maps.md) | 13章 | [Map生成と更新](./diagrams/08-maps-01.svg) |
| [09 Dashboard、内部API、Artifact](./09-interface-and-artifacts.md) | 14〜16章 | [Artifact送信](./diagrams/09-interface-and-artifacts-01.svg) |
| [10 デプロイ構成と非機能要件](./10-deployment-and-quality.md) | 17〜18章 | [デプロイ構成](./diagrams/10-deployment-and-quality-01.svg) |
| [11 第2リリースの公開条件](./11-release-plan.md) | 19章 | [公開の判定](./diagrams/11-release-plan-01.svg) |
| [12 受け入れシナリオ](./12-acceptance-scenarios.md) | 20章 | AC-01〜AC-38 |
| [13 決定事項と設計開始条件](./13-decisions.md) | 21〜22章 | 判断の根拠と未決事項 |
| [14 将来要件](./14-post-first-release.md) | 提供時期が未定の項目 | 実行過程の検証・専門性 |
| [15 顧客Projectの改善提案](./15-improvement-proposals.md) | 23章 | [改善提案から検証まで](./diagrams/15-improvement-proposals-01.svg) |
| [16 AWOPへの報告と運営側の改善](./16-awop-feedback.md) | 24章 | [報告から改善まで](./diagrams/16-awop-feedback-01.svg) |
| [17 第2リリースの要件](./17-second-release.md) | リリース全体の提供範囲・動作・公開条件 | [一般Taskの復旧](./17-second-release.md#stagingで確認する一般taskの復旧)・[S3復元試験](./17-second-release.md#公開前のs3復元試験) |

## 機能から探す

| 確認したいこと | 要件 | 受け入れ例 |
| --- | --- | --- |
| Markdownを読み込んで依頼を作る | [Markdownからの依頼作成](./03-request-contract.md#markdownからの依頼作成) | [AC-24](./12-acceptance-scenarios.md#ac-24-markdownからの依頼作成) |
| 調査結果を待つ実装チケットを受領する | [6.7 追加調査と実装チケットの受領条件](./03-request-contract.md#67-追加調査と実装チケットの受領条件) | [AC-16](./12-acceptance-scenarios.md#ac-16-explore-taskの正常終了) |
| 次のチケットを選び、本人のRunnerで受領する | [9.5 次に着手するチケットの提案](./06-task-assignment.md#95-次に着手するチケットの提案)・[9.6 実行先の選択](./06-task-assignment.md#96-実行先の選択) | [AC-25](./12-acceptance-scenarios.md#ac-25-候補の順序と実行先) |
| 未確認の条件と不足する根拠を引き継ぐ | [7.6 未確認の条件を次の実行に引き継ぐ](./04-workflow.md#未確認の条件を次の実行に引き継ぐ) | [AC-26](./12-acceptance-scenarios.md#ac-26-自動修正と担当者の再指示) |
| 修正後にどの検査をやり直すか決める | [7.6 合格した検査結果の再利用](./04-workflow.md#合格した検査結果の再利用) | [AC-13](./12-acceptance-scenarios.md#ac-13-finalizer) |
| 自動修正の上限に達したTaskを再開する | [7.10 自動修正と担当者の判断](./04-workflow.md#710-自動修正と担当者の判断) | [AC-26](./12-acceptance-scenarios.md#ac-26-自動修正と担当者の再指示) |
| 調査・実装・評価に専門性を適用する | [7.11 工程ごとの専門性](./04-workflow.md#711-工程ごとの専門性) | [AC-27](./12-acceptance-scenarios.md#ac-27-専門性と実行権限) |
| 追加の修正範囲を承認する、契約を再承認する | [11.1 同じ責務内の範囲変更](./07-conflict-and-gates.md#111-同じ責務内の範囲変更)・[11.4 仕様の再承認と計画の見直し](./07-conflict-and-gates.md#114-仕様の再承認と計画の見直し) | [AC-28](./12-acceptance-scenarios.md#ac-28-範囲追加と契約変更) |
| 担当者への通知と未読を確認する | [14.4 担当者への通知と既読](./09-interface-and-artifacts.md#144-担当者への通知と既読) | [AC-29](./12-acceptance-scenarios.md#ac-29-担当者への通知と既読) |
| Macアプリを更新する、devコンテナを登録する | [8.8 Mac版Runnerアプリの更新](./05-local-runner.md#88-mac版runnerアプリの更新)・[8.9 devコンテナ内のRunner](./05-local-runner.md#89-devコンテナ内のrunner) | [AC-30](./12-acceptance-scenarios.md#ac-30-runnerの導入と更新) |
| GitHubにログインして非公開リポジトリを連携する | [4.7 GitHub Appとセッション](./02-project-access.md#47-github-appとセッション)・[15.6 リポジトリの連携条件](./09-interface-and-artifacts.md#156-リポジトリの連携条件) | [AC-31](./12-acceptance-scenarios.md#ac-31-github-appと本人の権限) |
| 手戻りを解析し、改善提案を採用する | [23.2 手動の改善解析](./15-improvement-proposals.md#232-手動の改善解析) | [AC-32](./12-acceptance-scenarios.md#ac-32-改善解析と提案の採用) |
| 評価の正誤を確かめる | [23.2 評価の見逃しと誤った差し戻し](./15-improvement-proposals.md#評価の見逃しと誤った差し戻し) | [AC-32](./12-acceptance-scenarios.md#ac-32-改善解析と提案の採用) |
| AWOPに報告し、管理画面で受け付ける | [24.1 報告の確認と確定](./16-awop-feedback.md#241-報告の確認と確定) | [AC-33](./12-acceptance-scenarios.md#ac-33-報告の取消しと受付) |
| 構成マップを再解析し、履歴からファイルを開く | [13.14 一括再解析](./08-maps.md#1314-一括再解析)・[13.16 構成マップからファイルを読む](./08-maps.md#1316-構成マップからファイルを読む) | [AC-34](./12-acceptance-scenarios.md#ac-34-構成マップの再解析と閲覧) |
| 統合を確認してTaskを完了する | [7.9 DONEへの遷移](./04-workflow.md#79-doneへの遷移) | [AC-14](./12-acceptance-scenarios.md#ac-14-remote基準branchとdone) |
| 改名後に構成マップを更新する | [13.5 増分更新](./08-maps.md#135-増分更新) | [AC-12](./12-acceptance-scenarios.md#ac-12-構成マップの増分更新) |
| Projectの削除保留と復元を扱う | [4.8 Projectの削除保留](./02-project-access.md#48-projectの削除保留) | [AC-35](./12-acceptance-scenarios.md#ac-35-削除保留とバックアップ) |
| 本番の定期バックアップ失敗に対応する | [18.9 定期バックアップと復元](./10-deployment-and-quality.md#189-定期バックアップと復元) | [AC-35](./12-acceptance-scenarios.md#ac-35-削除保留とバックアップ) |
| 配布物の検証、Staging認証、ログアウトを確認する | [18.7 配布物の検証とログアウト](./10-deployment-and-quality.md#187-配布物の検証とログアウト) | [AC-36](./12-acceptance-scenarios.md#ac-36-配布とセッションの失効) |
| Git操作と監査記録の保存を確認する | [16.5 Git操作の監査と保存失敗](./09-interface-and-artifacts.md#165-git操作の監査と保存失敗) | [AC-37](./12-acceptance-scenarios.md#ac-37-git操作の再送と監査) |
| 解析が集中したときの応答を測定する | [18.10 システム全体の負荷対策](./10-deployment-and-quality.md#1810-システム全体の負荷対策) | [AC-38](./12-acceptance-scenarios.md#ac-38-解析の集中とproject間の公平性) |
| 公開前の復旧試験を確認する | [19.2 Stagingでの通信断と復旧](./11-release-plan.md#192-stagingでの通信断と復旧)・[19.3 S3からの復元](./11-release-plan.md#193-s3からの復元) | [AC-08](./12-acceptance-scenarios.md#ac-08-runner切断)・[AC-17](./12-acceptance-scenarios.md#ac-17-backup復元後の旧実行拒否) |

## 読み方

- 01〜16は機能別の要件と受け入れ条件を、17はリリース全体の要件をまとめる。状態や処理順の詳細は各機能の本文で確認する。
- 用語の定義は03、Task状態は04、実行管理の詳細は05〜07を参照する
- 要件を変更した場合は、関連する受け入れシナリオと決定事項も更新する
- 番号付きのP0章とAC項目には、本文の意味を変更しない `awop-requirement-id` コメントで安定IDを付ける。本文を変更する場合は、対応するTraceability表、Test、Evidenceの状態を同時にReviewする

## 参考資料

- [Draft 0.3時点の要件定義ドラフト レビュー結果](../archive/requirements/requirements-draft-review.md)
- [第2フェーズの要件検討ドラフト](../archive/requirements/requirements-phase-2-draft.md)
