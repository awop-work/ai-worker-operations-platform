# AWOP-10-31: Worker完了通知の自動送信修正

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：利用者のWorker通知復旧依頼、`.agents/coordination/README.md` Reportとattempt
- 対応AC：開発用Toolingのため製品ACは該当なし
- 依存：なし
- Repository：spec
- Group Branch：`coordination/worker-notification-fix-20261002`
- Integration target：`main`

## 目的

固定Worker Hostの完了通知がCoordinatorの入力欄に留まらず、自動送信されるようにする。

## Write Scope

- `scripts/agents/launcher.ts`
- `scripts/agents/agent-entry.ts`
- `scripts/agents/coordination-lib.ts`
- `scripts/agents/agent-transport.test.ts`

## 対象

- [x] 通常の`npm run agents`によるagent-entry経由のCodex起動を通知時にも正しく扱う
- [x] 直接Codex起動、非Codex起動の既存動作を保持し、再発を検出するTestを追加する

## 対象外

- 製品のTask／Execution／通知仕様、外部接続、秘密情報アクセス
- Sessionの起動・停止・再起動、既存Runtimeの削除
- Ticket／SummaryのWorkerによる編集、Commit／Push／PR作成

## 受け入れ条件

- [x] agent-entry経由の通常Codex Coordinatorに、本文と適切なEnter入力が送られる
- [x] 直接Codexおよび非Codex起動のsubmit選択が正しく、既存Session metadataも使用できる
- [x] WorkerのReport回収経路を変更せず、通知の実行経路で修正が利用される
- [x] `npm run check:agents`、`npm run agents -- --help`、`git diff --check`が成功する

## 検証

- [x] 起動wrapperと直接起動・非Codexの通知submit回帰Test
- [x] Agent型検査・既存Transport Test・指示リンク確認・help
- [x] Coordinatorによる差分と通知経路確認

## 実装メモ

調査時、Session起動コマンドは`node dist/repository-agents/scripts/agents/agent-entry.js`。launcherのisCodexAgentCommandはbasenameがcodexの場合だけkitty Enterを選び、wrapper起動ではCRへ落ちる。agent-entryはAWOP_BASE_AGENT_COMMAND未指定時にcodexを起動する。wrapper経由でも実際のCoordinator commandを扱い、非Codex overrideを誤判定しない最小変更を選ぶ。通知本文やRaw Logを外部送信しない。Worker Hostは稼働し全WorkerはIDLEで、対象Scopeは競合していない。外部前提Gateはない。

## Coordinator受入記録

worker-1 attempt-01の実差分とReportを確認し、`_collect`済み。変更はagent-entry、launcher、Transport Testの3ファイルでScope内。起動コマンドの解決はagent-entryの既存実行選択を使用し、launcherの通知・再送経路へ接続する。Worker HostとReport回収経路は変更していない。launcherの既存通知処理への小さな追加であり、独立した責務や不要な旧経路は増えていない。

Worker Evidenceで`npm run check:agents`（型検査、Transport Test 9件、指示リンク）、`npm run agents -- --help`、`git diff --check`の成功を確認。Coordinatorは差分確認を実施し、稼働中の既存Sessionで今回のWorker完了通知が自動到着したことを確認した。Session再起動は行っていない。非Codex overrideは回帰Testで確認し、非Codex実pane試験は行っていない。追加の利用者指示により、受入済み成果をCommitしてローカルmainへ統合する。Push／PRは未実施。
