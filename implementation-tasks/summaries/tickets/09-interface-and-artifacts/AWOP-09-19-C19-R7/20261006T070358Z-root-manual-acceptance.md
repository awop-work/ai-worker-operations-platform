# AWOP-09-19-C19-R7 実行Summary

- Worker: `root`
- Attempt: 手動記録／R7-local-acceptance
- Outcome: `completed`
- Execution Repository: `spec / control-plane / web / runner`
- Updated At: 2026-10-06T07:03:58Z

## 実行結果

管理者本人のDRAFTは保存→提出→確定を一操作で行える。各応答の内部Versionを次の操作へ渡し、途中失敗時は後続操作を行わず再取得する。Memberは提出まで、Viewerと別管理者の未提出Draftに対する直接確定は拒否する。

解析相関IDと任意監査メモ欄を主要編集画面から外し、「説明」に変更。既存の内部Versionを維持して表示を1始まりへ変換する。任意監査理由がない場合はAPI送信項目を省略し、null送信による入力拒否を修正した。

Generic Git解析はファイル内容を読まず、任意階層の.env／.env.* metadataを収集範囲から除く。サーバーは構造不変検証後に同じ除外を保存・提出・確定へ適用し、変更前のHistoryを保持する。実画面の既存Draftは通常保存で19→18 Pathになり、環境設定情報を除外した。DRAFTのままで、実データの確定・解析再実行は行っていない。

Runner 0.1.38は許可された署名・Apple公証を実施し、ローカルdownload、installed service、Applications Appを同版へ更新。既存状態と0.1.37を保持し、更新後の接続・Codex AVAILABLEを確認した。更新時に残った停止済みIPC socketは使用者なしを確認して退避した。管理サーバーは既存Nextの起動フック再コンパイルで復旧し、追加サーバーは起動していない。

## 変更Path

- Web: src/app/project-maps/、src/app/human-gates/、src/app/project-dashboard/project-dashboard.tsx、src/app/request-contract-approval.tsx、src/lib/display-version.ts と対応Test。
- Control Plane: src/control-server/persistence/baseline-draft-map-projection.ts、baseline-draft-repository-transaction.ts、tests/integration/awop-08-04-baseline-draft-persistence.test.ts、tsconfig.control-plane-tests.json。
- Runner: src/initial-analysis/generic-git-analyzer.ts と実Git Test。
- Spec: requirements/08-maps.md、requirements/09-interface-and-artifacts.md、R7 Ticketと実行順。

## 検証

- Web: npm test 65/65。最終変更後の関連Test73/73、Dashboard render37/37、typecheckと対象Lint成功。
- Control Plane: build:control-plane-tests:compiled成功。専用PostgreSQL24/24、skipなし。既存fixtureは現在のbinding識別子と再解析相関に同期。構造保護・transaction rollback・過去履歴・実DB確認を含む。
- 除外処理を一時的に無効にした生成物で追加回帰Testが失敗し、元へ戻したTestが成功することを確認。
- Runner release source: build成功、Unit734成功／既存skip1、実Gitを含む対象7/7。署名・公証・公式distribution／DMG verify成功。
- 実download SHA256は公証済みDMGと一致。service・Applications Appはともに0.1.38。
- 実画面: 保存成功、説明ラベル、監査メモ・相関ID非表示、.envなし、編集履歴の表示1→2、管理者の確定ボタンを確認。
- Ticket parser、acceptance helperの型検査、git diff --check成功。

## Findings

- 既存初期解析はGit metadataを読むため、.envがScopeに存在したことだけで秘密値を読んだことにはならない。
- 管理者の確定は既存APIを順に呼ぶため、途中の保存・提出が成立してから失敗する場合は、その実状態を再取得する。全操作を一Transactionに変更していない。
- 操作の監査記録は入力欄削除後も保持する。
- Commit・Push・PR作成なし。既存の別作業差分を保持。

## Follow-up

利用者による実Draftの確認・確定。実データへの確定クリックは受入Testの代わりに行わない。
