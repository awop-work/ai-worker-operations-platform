# AWOP-09-23: タスク画面からの作成・相談再開

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) §14.1・§15.2、[03](../../../requirements/03-request-contract.md) のRequestからTask Contract承認まで
- 対応AC：利用者承認済みの画面導線変更
- 依頼根拠：2026-09-30「相談・依頼をタスク画面の作成ボタンから開く」「チケット化して進め、親完了後にPR」
- 依存：AWOP-09-03、AWOP-09-04（ともにDONE）
- 子Ticket：AWOP-09-23-C0
- 所有Repository：`awop-web`
- Canonical Group：AWOP-09-23
- Integration target：`awop-web:develop`、正式記録は仕様Repositoryの`main`
- Delivery Branch：`delivery/awop-09-23-task-creation`

## 目的

利用者がタスク一覧から新規作成を始め、作成途中の相談も同じ入口から再開できるようにする。

## 対象

- [x] タスク一覧に「タスクを作成」と「作成途中の相談」の入口を設ける
- [x] 既存Request画面へ新規作成／本人の非公開相談一覧を指定して遷移する
- [x] Project Navigationから独立した「相談・依頼」を外し、Request一覧・詳細でもタスクのNavigationを有効にする
- [x] Request画面からタスク一覧へ戻れ、既存の詳細URLからの承認・相談を維持する

## 対象外

Request・Taskの状態契約、承認、本人認可、API、DB、Runner、Git自動化は変更しない。相談だけでTaskが作成済みになったと誤認させない。依存追加・新しいAPI・Staging Deployは行わない。AWOP-09-21は別担当のため変更しない。

## 受け入れ条件

- [x] Taskが0件でも「タスクを作成」から同じProjectの相談を開始できる
- [x] 作成途中の相談へ直接移動し、既存の本人・Projectの非公開範囲の一覧からChatを再開できる
- [x] Navigationはタスクに集約され、新規作成・相談一覧・詳細からタスク一覧へ戻れる
- [x] 入力・承認・本人認可・Project境界を維持し、Task一覧の検索・状態絞り込みも維持する
- [x] 長い見出し・狭い画面・キーボード操作でもリンクを利用できる
- [x] 子Ticketの実差分・対象検証・最終統合差分をCoordinatorが確認し、不要な構造やScope外変更がない

## 検証と引渡し

子C0の局所render／遷移先Test、既存の本人・Project否定系、Typecheck、変更Path Lint、差分検査を根拠にCoordinatorが親ACを確認する。API／DBの変更はないため実Staging・実DBの再試験は追加しない。最終PR CIがRepository全体の回帰を所有する。

親受入完了後にWebのdevelop宛て通常PRを作成する。親・子正式TicketとSummaryはこの親単位で仕様main宛て通常PRへまとめる。製品Sourceを仕様Repositoryへコピーしない。MergeとDeployは含まない。

## Coordinator親受入Evidence

子C0のcompleted Report・実差分・対象検証を確認し、親の導線ACを確認した。通常Test14件、対象Request／Navigation 7件、対象render 2件、Typecheck、Lint、Buildは成功。実リンク・Project IDのエスケープ・不正タブの安全な既定値・本人限定の再開一覧・空Task一覧の入口を確認した。検索・状態絞り込み・既存承認処理は維持している。

狭い画面の折り返しとキーボードのfocus表示はCSS・実リンクと対象Testで確認した。実Browser目視とStaging Deployは未実施。通常CI対象外の既存home-route期待値矛盾1件は今回の対象外として記録し、対象Request Test成功と区別する。

最新develop `acbd756`への統合は競合なし。新Testを内容変更なく`tests/task-creation-navigation.test.ts`へ配置し、既存Map Testを保持して最終配置の2件が成功した。最終Sourceの構造レビューでScope外変更、追加依存、不要な抽象化がない。子の成果は親全ACを覆い、残る子・親の実装Gateはない。全体回帰は最終PR CIが所有する。

## 作業先と開始確認

Workerは既存Session `coordination/awop-11-02-c0` のWeb Worktreeを使う。Baseは`0811e41`、製品Sourceはclean、`next-env.d.ts`だけが利用者のdev起動による生成変更。仕様側は別Ticketの差分があるためSessionの切替をしない。Delivery Group Branchは最新取得済みdevelop `acbd756`から用意し、受入後にこのGroupの差分だけを移してPRを作る。既存Sessionへは別Ticketの成果を混ぜず、Generated FileもCommitしない。

## PR引渡し

親受入完了後に[通常Web PR #24](https://github.com/awop-work/awop-web/pull/24)を`develop`宛てに作成した。Headは`b433cacc187f1298484a5f2de296596ee53e5a99`、変更は今回の11ファイルだけ。Sessionの同じ製品差分もCommit `69ff418`へ保存し、生成Fileや他Ticketの未Commit差分をPRに含めていない。MergeとDeployは未実施。

## Ticket ID訂正

利用者の指示で正式IDをAWOP-09-23へ訂正した。Worker割当とattempt 1 Reportは旧ID AWOP-09-22-C0で生成・回収済みであり、同じ実装とValidationをこのTicketへ引き継ぐ。再実装や同一Snapshotの再試験は行わない。旧IDのReport artifactは履歴として保持する。
