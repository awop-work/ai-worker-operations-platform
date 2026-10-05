# AWOP-05-10-R56: Coordinator通知の貼り付けと送信を分離

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 所有Repository：ai-worker-operations-platform
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main
- 対応要件：利用者のWorker終了通知不達の調査・修正依頼、開発用Coordinationの通知境界
- 対応AC：本Ticketの受け入れ条件（製品RuntimeのAC変更なし）
- 依存：AWOP-05-10-R29（DONE）

## 目的

Worker終了通知の本文と送信キーを区別してWezTermへ渡し、Codexの連続入力による貼り付け検出がEnterを改行として取り込む経路を避ける。

## 調査根拠と開始Gate

現行launcherは本文とKitty Enterの両方を `send-text --no-paste` で直列送信する。Codex 0.160.0公式入力処理では連続文字のpaste burst中のEnterを改行として取り込み、Enter抑制Windowは120ms。隔離した端末への現行送信では本文とEnterの到着間隔は約14.6msだった。過去の失敗時刻は保存されていないため、失敗した通知個別の原因は断定しない。

利用者はこの調査に基づく修正を承認済み。全WorkerはIDLE、Repositoryはclean、R29はDONE、非重複Scopeを確認。外部読取・push・依存Installは不要。Runtime Rootは既存Sessionの割当／attemptだけに使用する。管理Sessionのstart／stop／再起動は禁止。

## Write Scope

- `scripts/agents/launcher.ts`（通知の送信手順と最小限のtest seam）
- `scripts/agents/agent-transport.test.ts`（通知transportの回帰）
- `.agents/coordination/README.md`（送信判定の限界と稼働Hostへの採用条件のみ）

正式Ticket、Summary、製品Runtime、Build世代の生成物はWorkerの編集対象外。

## 対象

- [x] Codex通知の本文を明示的なpasteとして渡し、Kitty Enterをキー入力として別に送る
- [x] 送信順序、失敗時の中断、非Codex通知、wrapper／直接Codexコマンドの識別を既存経路で保持する
- [x] 連続入力への回帰を検出するtransport testを追加・更新する
- [x] 既存Hostが保持する世代と新CLIの採用条件を説明する

## 対象外

- Codexの設定変更、インストール、依存追加、queue／app-serverへのtransport移行
- Codexが処理を受理したことをACKで保証する新機能
- Host再起動、管理paneへのWorkerによる入力、既存Build世代の上書き
- 製品Task／Execution、DB、API、AI、外部サービス操作、push／PR作成

## 受け入れ条件

- [x] Codex本文が `--no-paste` の連続キー入力にならず、本文とKitty Enterが正しい順で送信される
- [x] 本文送信失敗ならEnterを送らず、本文／Enterいずれかの失敗でtransport成功を返さない
- [x] 非Codexの既存CR送信とCoordinator wrapper識別が回帰しない
- [x] WezTerm終了コードをCodex受理ACKと誤認しない。稼働中Hostには古いlauncherが残り得ることを記録する
- [x] 必須Toolingチェックと隔離したtransport検証が成功し、Session停止／再起動や秘密値の取得を行わない

## 検証

- [x] 修正前の連続入力送信に対して回帰testが失敗することを安全に確認する
- [x] `npm run check:agents`
- [x] `npm run agents -- --help` の実出力
- [x] `git diff --check`
- [x] Coordinatorによる独立差分Reviewと隔離端末でのpaste境界／Enterの確認

## 実装メモ

WezTermの `send-text` は `--no-paste` を省略するとbracketed paste対応端末に明示pasteを送る。本文とEnterで異なる引数を持つ最小の手順にする。既存非Codexの送信方式を不要に変えず、時間待ちだけへの依存は避ける。Testは返す配列の同義反復だけではなく、実際のsubprocess引数、順序、失敗処理を検証する。

Node／npmの既定が古い場合、利用可能なNode 24を使う。外部Installは行わない。運用READMEがWorkerから書込不能なら部分成果としてCoordinatorへ返し、コード・局所検証は継続する。

## attempt-01回収後のCoordinator確認

コード2 Pathと回帰testを確認し、partial Reportを回収した。Workerは旧送信方式への一時変更で回帰testの失敗を確認して復元済み。Worker環境のNode 22の結果とは別に、Coordinatorは利用可能なNode 24.18.0で `npm run check:agents` を実行し、17 pass／0 fail／0 skip、44文書のlink check成功を確認した。`npm run agents -- --help` の実出力、`git diff --check` も成功。

別の診断paneでbracketed paste modeを有効にし、新世代の実際の `sendWezTermMessage` を実行。受信は `CSI 200~`、ダミー本文、`CSI 201~`、独立した `CSI 13u` の順で、senderはtrue。管理pane／モデル／製品には入力せず、診断paneだけを終了した。これは端末transportの検証であり、Codex受理ACKではない。

Workerから書込不能だった運用READMEはCoordinatorが補完した。最終handoffでは現差分とScopeを読み取り専用で確認し、completed Reportを返す。成功済み検証や旧方式への一時変更は再実行しない。Session再起動、生成済み世代の上書き、Commit／pushは行わない。

構造Reviewでは本文のpaste有無とキー送信を既存launcher内で区別し、既存の失敗判定／retryを保持していることを確認。新しいLayer、Feature Flag、Package、製品Contractの変更はなく、追加の構造Follow-upは不要と判断した。現在のHostへの採用とCodex受理ACKは上記の対象外・運用上の限界として残す。

## Coordinator受入記録（2026-10-04）

attempt-02のcompleted Reportを確認して回収後、上記AC・独立Review・Node 24の検証・実WezTerm transportのEvidenceに基づき `_accept` でDONEとした。全WorkerはIDLE。既存Sessionは停止／再起動しておらず、旧Hostの送信方式は新Session開始まで残る。外部接続、push、PR作成は行っていない。
