# AWOP 第2フェーズのシステム要件レビュー

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-11T23:39:03Z

## 実行結果

第2リリースの柱は、受領済みTaskでの修正と別Taskでの改善、Apple Silicon Mac上のLinux devコンテナでの実行である。どちらも既存の役割分担で説明できる。章に分ける前に、**計画を止める条件、情報を見せる相手、承認後に再開する人、完了後に残る処理、提供に必要な検証**を揃える必要がある。

[目次と読み方](../../../../requirements/README.md#読み方)に沿って01〜14、製品の[実行構成](../../../../requirements/coordinator-worker-architecture.md#レイヤーの責務)、関連ADR・正式Ticket・実装を確認し、[第15章](../../../../requirements/17-second-release.md)と[検討ドラフト](../../../../archive/requirements/requirements-phase-2-draft.md)を比較した。第15章を第2リリースの合意本文とし、[前回の方針記録](./20261211T151500Z-phase-2-second-review-decisions-coordinator.md#L9-L11)は本文への反映状況を調べる手掛かりとした。以下の「案」は今回の提案で、決定には含めない。

## 変更Path

- このSummaryのみ。要件、設計、Ticket、実装は変更していない。

## 検証

- spec `df8489c124` の作業ツリーを確認した。目次、ドラフト、第15章のSHA-256先頭12桁は順に `9839ee6f8909`、`f65d8e8b76c4`、`3498efe207ef`。3文書のローカル参照391件で、ファイルや見出しの欠落は検出しなかった。
- 実装は control-plane `82266bea7c` と runner `9e82198a9e` の該当経路を静的に確認した。以下でWorkflowは `vendor/workflow/awop-workflow/src`、Runnerは `crates/awop-runner/src` を指す。外部接続、実機試験、復元試験は行っていない。
- 記録を作成する前に、awop-ops の既存ローカル実行ファイルで `check-traceability`、`check-decision-mapping`、`check-open-decisions` を実行し、3件とも失敗した。検査対象のずれと既存の依存関係の指摘は末尾に記す。
- `git diff --check` とこの記録の空白・参照先の確認で問題は見つからなかった。

## Findings

[先に整理する要件](#1-初期計画で調査を始められない場合がある) ・ [未決事項の仕分け](#8-ドラフトの未決13項目と仮置き2点の仕分け) ・ [受け入れ例](#9-受け入れシナリオの追加案) ・ [文書検査](#10-文書検査が想定する範囲と現在のid)

### 1. 初期計画で、調査を始められない場合がある

[第15章](../../../../requirements/17-second-release.md#承認後の初期計画)は変更前の振る舞いの根拠が不足すると計画生成を止める。[03 §6.2](../../../../requirements/03-request-contract.md#L109-L126)と[07 §10.2](../../../../requirements/07-conflict-and-gates.md#L96-L108)は技術範囲を確定できないときにExplore Taskを作る。「注文取消」のノードしかなく、発送後の取消可否が分からない例では、実装を止めることは明確だが、調査の起票まで止めるかが分からない。[空のVersion 0](../../../../requirements/08-maps.md#L124-L128)や[新設予定のノード](../../../../requirements/08-maps.md#L172-L178)でも、既存ノードと同じ証明を求めると新規開発が止まり得る。現行のWorkflow `request_initial_plan_proof.rs:19–37` は各Taskに空でない影響範囲と根拠参照を求め、`request_initial_plan_store.rs:348–375` はMapの版とノードも照合する。

**案** 既存動作を確認できる場合、調査対象と読取許可だけを確認できる場合、調査対象すら特定できない場合を分ける。2番目で読取専用のExploreを許す最低条件、新設の場合に「既存動作なし」を示す方法を決める。起票前に止まった場合は承認済みRequestに理由を示し、依頼者が同じ契約版で再試行できる条件を決める。まだ存在しないTaskのWAITINGやHuman Gateには頼れない。[承認と再計画](../../../../requirements/03-request-contract.md#L185-L203)

### 2. GitHubの本人認証とファイル閲覧の用途が揃っていない

[02](../../../../requirements/02-project-access.md#L62-L64)・[04](../../../../requirements/04-workflow.md#L184-L186)・[09](../../../../requirements/09-interface-and-artifacts.md#L138-L148)・[ADR 0005](../../../../decisions/0005-auth-session-boundary.md#L195-L207)はログイン直後にトークンを破棄し、Git操作はローカルで行う構成を前提とする。[第15章](../../../../requirements/17-second-release.md#ログイン中の認証と有効期限)はログイン中の暗号化保管を認める。これは意図した仕様変更で、ログイン用の本人認証、閲覧者の読取権限、Runnerが担当者本人として行うPush・PRを区別して改訂する必要がある。現行の control-plane `crates/awop-control-plane/src/oauth_login.rs:85–113` は本人情報を返し、`github_repository_probe.rs:85–108` は別の認証経路で基準ブランチを確認する。移行時に既存の数値IDとProjectの所属・Roleを維持できることも確認する。

**未整合** 第15章192行と[方針記録の用途制限](./20261211T151500Z-phase-2-second-review-decisions-coordinator.md#L44-L53)は、本人の認証情報を本文表示に使えるのを非公開リポジトリに限る。一方、[同じ記録の公開リポジトリの項](./20261211T151500Z-phase-2-second-review-decisions-coordinator.md#L203-L210)は公開本文にも使う。公開時の取得方法を一つに決め、連携後に非公開に変わった場合と、過去版の取得中に権限を失った場合も[閲覧時の権限](../../../../requirements/17-second-release.md#githubでの閲覧と権限)で判定する。非公開本文の一時取得と、[AC-10](../../../../requirements/12-acceptance-scenarios.md#L119-L131)のローカル保持・添付共有も区別する。

### 3. 顧客の報告からAWOPの改善提案までの境界が曖昧

[第15章](../../../../requirements/17-second-release.md#awopに報告)は、報告先を問い合わせに限定し、AWOP側にチケットを作らないとする。[方針記録](./20261211T151500Z-phase-2-second-review-decisions-coordinator.md#L25-L35)には、収集後のバッチが複数の問い合わせをまとめ、AWOP自身のProjectに別の提案を作るとある。報告時の転記禁止と後日の新規起票を分ければ両立する。ただし[起票時に必要な確認方法](../../../../requirements/17-second-release.md#お問い合わせから改善提案を作る手順)を、誰がどの段階で補うかが残る。

**要判断** Project参加者に見せる改善提案、許可された運用者だけが見る問い合わせ、AWOP側で共有する提案の3つに分けて項目を定める。許可した4項目以外の顧客情報が混じる自由記述、管理者の確認後に内容が変わった場合、収集前の取消・権限喪失・Project削除を扱う。特に、報告した時点で確認した文面と収集時点の文面が違う場合に何を送れるかを決める。運用者の閲覧例外を[他Projectの情報全般](../../../../requirements/02-project-access.md#L111-L123)へ広げない。

### 4. 同じTaskを続ける場合と、判断を待つ場合に異なる規則がある

[07 §11.1](../../../../requirements/07-conflict-and-gates.md#L194-L214)と[AC-11](../../../../requirements/12-acceptance-scenarios.md#L137-L145)は承認に依存しない作業の継続を認める。[07 §12.4](../../../../requirements/07-conflict-and-gates.md#L280-L307)ではHuman GateでWAITINGになる。現行の範囲拡張処理は継続範囲を空にする（Workflow `execution_result/scope_gate.rs:49–81`）。[方針記録](./20261211T151500Z-phase-2-second-review-decisions-coordinator.md#L106-L121)も当該Taskの停止を選んでいる。子Taskや差し戻し対応Taskの実行可否まで一律に変更しない。

| 発生したこと | 判断する人と次の操作 |
| --- | --- |
| 承認範囲内の修正 | 同じTaskで再計画・再検証する。別Taskの開始には本人の受領が要る。 |
| 同じ責務で契約内の追加ファイル | 担当者がWebのHuman Gateで判断し、競合を再確認する。コメントの既読は承認にならない。 |
| 契約を超える変更 | 依頼者が元の入口で新しい契約版を承認する。担当者のRunnerで計画を見直す。[06の明示再開](../../../../requirements/06-task-assignment.md#L96-L100)に対して、この場合だけ自動再開する方針が本文に未反映。 |
| 別の責務の変更 | [07 §11.2](../../../../requirements/07-conflict-and-gates.md#L216-L228)の子Task分割を適用する。契約外なら分割の前に再承認する。 |

[第15章](../../../../requirements/17-second-release.md#追加修正の承認依頼と再承認の通知)では通知先は実行者だけである。依頼者が別人なら、承認を待っていることを依頼者が確認できる画面も受け入れ対象にする。再承認時の通知・2件目以降の未読と、既読にした直後に新しい通知が届く場合を含める。再承認後の計画見直しと再開は[正式Ticket C5](../../../../implementation-tasks/04-workflow/tickets/AWOP-04-13-C5-reapproved-task-plan-handoff.md#L1-L9)・[C2](../../../../implementation-tasks/04-workflow/tickets/AWOP-04-13-C2-recovery-controller.md#L1-L9)ともに作業中である。手順の合意と実装の受け入れを区別する。

### 5. 統合の確認、Taskの完了、Mapの更新は別の判定になる

- [第15章214行](../../../../requirements/17-second-release.md#git操作の監査とdb保存失敗の通知)の「Finalizerが行った…統合」は自動Mergeを含むように読める。[04 §7.7〜7.9](../../../../requirements/04-workflow.md#L162-L245)ではFinalizerがCommit・Push・ドラフトPR作成、担当者のRunnerが統合確認、Control ServerがDONE判定を行う。[前回の訂正方針](./20261211T151500Z-phase-2-second-review-decisions-coordinator.md#L128-L132)に沿えば、監査対象を操作と統合確認に分ければよい。
- [第15章246〜254行](../../../../requirements/17-second-release.md#実装taskの完了と構成マップの更新)ではMap更新を待たずに完了し、同一性を確定できなければ現行Mapを維持する。[第1フェーズの例外](../../../../requirements/13-decisions.md#L184-L188)があるため、完了条件が初めて緩むわけではない。現行Workflowの試験 `workflow.rs:161–175` もMap未更新での完了を許す。第2リリースでMap Change Approvalを廃止するため、04・07・[08](../../../../requirements/08-maps.md#L106-L120)・09・11・[AC-02](../../../../requirements/12-acceptance-scenarios.md#L21-L25)・[AC-12](../../../../requirements/12-acceptance-scenarios.md#L147-L153)・[AC-14](../../../../requirements/12-acceptance-scenarios.md#L173-L185)と実行構成図が改訂対象になる。統合確認の判断と、手動解析の下書きを管理者が確定する操作は残る。
- [方針記録](./20261211T151500Z-phase-2-second-review-decisions-coordinator.md#L90-L98)は未反映の完了Taskを競合判定に使い続けない。したがって「最新の確定Map」と「最新のコード」が異なる期間がある。後続の初期計画で古い根拠を使える条件、手動確定の後に古い自動更新が到着した場合を[版の再確認](../../../../requirements/08-maps.md#L148-L160)と合わせて決める。[ドラフトの分割・統合時の規則](../../../../archive/requirements/requirements-phase-2-draft.md#L351-L357)を改名と同様に本文へ反映する。現行の `crates/awop-control-plane/src/map_incremental_consistency.rs:487–492` は同一性を確認できても改名を承認候補にする。

### 6. 最低限の公開条件と、提供する機能ごとの条件を分ける

| 根拠 | 現時点で読める範囲 |
| --- | --- |
| 第15章で公開前の合格を明記 | [通常起動のMacで一般Taskを切断・復旧](../../../../requirements/17-second-release.md#stagingで確認する一般taskの復旧)、[実S3で2件を保存し、片方を削除して次のバックアップ前に隔離復元](../../../../requirements/17-second-release.md#公開前のs3復元試験)。[AC-17](../../../../requirements/12-acceptance-scenarios.md#L225-L237)の復元前の実行拒否も維持する。 |
| 第15章で未完でも公開可能 | [ドラフトPR作成後の通知消失からの復旧検証](../../../../requirements/17-second-release.md#pushとドラフトpr作成)、[12言語の一部](../../../../requirements/17-second-release.md#多言語の静的解析)。PRの重複防止そのものは必要。 |
| 方針記録に追加条件あり | [同じTaskで再計画、提案から改善Task、コンテナでの一連動作、B-09実測](./20261211T151500Z-phase-2-second-review-decisions-coordinator.md#L308-L321)。[10 §18.6](../../../../requirements/10-deployment-and-quality.md#L161-L167)は本番開始前の容量判断を既に要求する。安全処理の初期値だけでは合格しない。 |

**要判断** 同じ方針記録ではSEC-01〜04やClaude Codeの修正を公開の必須条件から外している。一方、[SEC-04](../../../../requirements/17-second-release.md#配布物の検証とログアウト)はコンテナ起動前の署名・チェックサム検証を必須とする。提供経路を一部延期する場合と、提供する経路で検証を省く場合は結果が違う。提供する経路では安全条件を満たすことを公開判定に含める案を勧める。

[両CLIの要件](../../../../requirements/17-second-release.md#既存のai工程に専門性を付与する)には調査・実装・評価とgeneral・Database・Securityの組合せがある。現行Runnerの `cli_adapters/mod.rs:644–650` はClaude Codeで実装以外を拒否し、`analysis/initial_impact.rs:66–67` も初期解析で拒否する。第2リリースの受入対象と公開時点の対応表示、改善解析に使えるCLIを分ける。改善解析ジョブでのClaude Code対応は未確認である。

### 7. 第2リリースで変える点と、現行文書の中で古くなった点

| 対象 | 照合結果 |
| --- | --- |
| 受領順と自己割当 | [第15章30〜43行](../../../../requirements/17-second-release.md#次に着手するチケットの提案)と[07 §10.4](../../../../requirements/07-conflict-and-gates.md#L126-L134)は同一対象の先着順を維持する。現行Workflow `runner_task_read.rs:98–117` と `runner_receipt.rs:148–161` は候補と受領をProject先頭に限定し、`web_receipt.rs:168–193` はRunner候補が複数だと拒否する。独立Taskの途中受領と[Webの実行先選択](../../../../requirements/17-second-release.md#webでtaskの実行先を選ぶ)は実装変更が必要。[06](../../../../requirements/06-task-assignment.md#L29-L41)・[AC-03](../../../../requirements/12-acceptance-scenarios.md#L29-L37)では、未割当のまま受領する操作と、本人の明示操作で自己割当と受領を同時に確定する操作を分ける。 |
| 初期解析 | [08 §13.7〜13.8](../../../../requirements/08-maps.md#L134-L146)には管理者が開始し手動編集できる記述がある。[09 §14.3](../../../../requirements/09-interface-and-artifacts.md#L85-L103)は登録時予約・条件成立後の自動開始・編集欄なし。[第15章200行](../../../../requirements/17-second-release.md#リポジトリの連携条件)は09と一致する。管理者による確定、失敗後のやり直し、確定後の手動再解析は別操作。 |
| Supervisor | [横断説明](../../../../requirements/coordinator-worker-architecture.md#L103-L105)は担当者のRunnerに限定している。[04 §7.3](../../../../requirements/04-workflow.md#L96-L102)・[AC-19](../../../../requirements/12-acceptance-scenarios.md#L253-L261)では依頼時は依頼者、明示割当後の計画見直しは担当者、受領後は結び付いたRunnerが担う。[構成図のMap更新からDONEへの順序](../../../../requirements/coordinator-worker-architecture.md#L123-L141)も見直す。 |
| 権限 | [ADR 0007](../../../../decisions/0007-w5-access-pairing-acceptance-baselines.md#L25-L31)はProjectごとのRole権限編集を認めるが、[02](../../../../requirements/02-project-access.md#L67-L83)・[09](../../../../requirements/09-interface-and-artifacts.md#L69-L71)は固定している。改善提案の採用、問い合わせの報告、優先度変更についても、誰にどの操作を認めるかを固定の権限表で明示する案が整合する。 |
| 配布と環境 | [11のZIP・Ubuntu 24.04](../../../../requirements/11-release-plan.md#L37-L41)は[13のDMG](../../../../requirements/13-decisions.md#L182)・[B-07改訂3の26.04](../../../../requirements/13-decisions.md#L131)より古い。正式なMac配布物と内部用ZIPを区別する。 |
| 削除済みProject | [第15章283〜285行](../../../../requirements/17-second-release.md#削除したprojectの復元防止)は最新のS3台帳を必須としている。[運用手順](../../../../operations/backup/control-plane-recovery.md#L77-L81)と control-plane `crates/awop-control-plane/src/project_deletion.rs:328–351` では台帳の仮登録と確定の間にDB削除が確定する。前段失敗なら管理者が再試行でき、後段失敗ではProjectが既に消えている。後者で運用者が台帳を照合した結果や保留理由を、管理者がどこで確認できるかが残る。 |

受領順と削除台帳は[直近の更新](./20261211T232331Z-phase-2-receipt-and-deletion-decisions-coordinator.md#L11-L14)を両文書で確認した。「候補は最大1件」「台帳を廃止する」という古い案は採用しない。

### 8. ドラフトの未決13項目と仮置き2点の仕分け

[未決事項一覧](../../../../archive/requirements/requirements-phase-2-draft.md#L16-L37)の行順に整理した。「記録」は本文に未反映の方針を含む。右欄は要件として答えが必要な点であり、先に実装方式を決める必要はない。

| 項目 | 本文または記録で分かること | 残る判断・受け入れの境界 |
| --- | --- | --- |
| GitHub連携 | [記録](./20261211T151500Z-phase-2-second-review-decisions-coordinator.md#L42-L53)はセッション単位で保持・更新し、更新失敗時はログインを維持して再認可を求め、バックアップから除外する。[個人非公開の管理権限・App失効時の扱い](./20261211T151500Z-phase-2-second-review-decisions-coordinator.md#L201-L232)も記録済み。 | 公開本文に使う認証の矛盾を解消する。既存連携の移行時期、失効と更新が重なったとき、他のブラウザへの影響を明記する。 |
| ファイル本文 | リポジトリ・基準コミット・当時の相対パスで特定する。非公開はProjectとGitHubの両方の読取権限が必要。 | 保存・キャッシュの可否と期限、容量・バイナリ、解析除外ファイル、秘密情報、閲覧監査、取得不能時の表示。別の版や同名ファイルを代用しない。 |
| AWOPへの報告 | [記録](./20261211T151500Z-phase-2-second-review-decisions-coordinator.md#L13-L35)に運用者の認可・監査、収集前の取消、顧客Project削除時の報告元名の置換がある。 | §3の送信内容、起票者、確認方法。**仮置き1**の「受付済み」のみで返信なしを確定するか。 |
| devコンテナ | [第15章](../../../../requirements/17-second-release.md#runnerの実行制限と登録情報の保護)は制限不足なら実装とコマンドを拒否。[記録](./20261211T151500Z-phase-2-second-review-decisions-coordinator.md#L75-L88)はRunner登録情報を守れない場合に限りペアリングから拒否する。 | 登録条件と実行条件を分ける。自動起動、再起動時の受領同意、対応CPU、削除時・再作成時の旧登録失効と中断Taskの処理を決める。再作成は新IDで、自動引継ぎはしない。 |
| Mac更新 | [05 §8.2](../../../../requirements/05-local-runner.md#L56-L70)で失敗時は旧版と状態を保持して安全停止。手動の受領停止も維持する。 | 実行中や外部操作の照合中に更新を押した場合の延期・再操作、失敗後の復帰。コンテナの[更新と再ビルド](../../../../archive/requirements/requirements-phase-2-draft.md#L128-L135)も区別する。 |
| 次のチケット | 提案順、未割当の引受け、CLI実行先は本文にある。[現行の優先順位管理](../../../../requirements/02-project-access.md#L69-L75)はAdmin。 | 新旧Taskの既定値、履歴、Memberにも変更を認めるか。操作中のCLIでは実行不可で別Runnerなら可能な場合の表示。関係図で依存、親子、競合、提案元・改善先をどこまで区別するか。 |
| 継続開発と通知 | [再試行上限](../../../../archive/requirements/requirements-phase-2-draft.md#L149-L151)と再計画は別。通知相手は実行者で、[記録](./20261211T151500Z-phase-2-second-review-decisions-coordinator.md#L166-L169)ではAIコメントは全員に公開し、承認履歴は制限する。 | 再計画の打切り条件と到達時の状態、引継ぎ記録、通知の保持・再配信・未読単位。CLI内の質問、WebのHuman Gate、契約承認の入口を分ける。 |
| 承認後の初期計画 | 依頼者のRunnerで提案し、Serverが検証する。 | §1の最低限の根拠、停止理由の判定者、通知・再試行。契約改訂やMap更新後に古い計画を採用しない。 |
| 改善提案 | [記録](./20261211T151500Z-phase-2-second-review-decisions-coordinator.md#L170-L195)に採用Adminが依頼者になること、提案と報告の別状態、本人Runnerの読取専用解析ジョブがある。 | 手戻りの種類、発生日の時差、失敗理由・使用版の保存、同時実行・切断・取消・部分結果、複数Adminの同時採用。現行[合格時の記録](../../../../requirements/04-workflow.md#L152-L160)に加え、不合格時にも必要な証拠を定義する。 |
| 構成マップ | [60秒で進捗不明](../../../../archive/requirements/requirements-phase-2-draft.md#L474-L480)は既定。版は[Projectで共有し、基準コミットはリポジトリ別](../../../../implementation-tasks/08-maps/tickets/AWOP-08-04-R11-pr78-multi-repository-version.md#L34)。[解析ごとのRunner選択](./20261211T151500Z-phase-2-second-review-decisions-coordinator.md#L246-L250)も記録済み。 | 失敗確定の条件、遅れて届いた結果、未確定の下書きがある場合の一括再解析、他リポジトリのみ更新された版を履歴に出すか、履歴の保持期間。 |
| 専門性 | [記録](./20261211T151500Z-phase-2-second-review-decisions-coordinator.md#L263-L275)では一工程につき一分野。該当なしはgeneral。長期の4担当・15分野は今回の必須範囲に含めない。 | 適用条件・同程度の候補の扱い・選定理由を誰に見せるか。追加評価を検討する「重大な見落とし」の件数は後続判断にできる。 |
| 配布・バックアップ | [記録](./20261211T151500Z-phase-2-second-review-decisions-coordinator.md#L283-L290)でStagingと本番のバケット・IAM・鍵を分離。第15章では本番のみ12時間ごとに取得し、成功5世代を保持する。 | SEC-01の非担当者の範囲と検証記録。バックアップ失敗の通知先・再試行・最後の成功から12時間を超えた場合の扱い。定期実行間隔だけでは復旧目標を保証できない。 |
| 負荷・公開 | §6の条件に加え、[下書き](./20261211T151500Z-phase-2-second-review-decisions-coordinator.md#L148-L156)は候補別、本人が削除するか参加解除・Project削除まで保持する方針。 | 負荷条件、許容待ち時間、拒否率、他Project・安全処理の合否。目標日はリリース計画へ分ける。 |

**仮置き2** GitHub Appが要求する権限には[内容とメタデータの読み取りに限る方針記録](./20261211T151500Z-phase-2-second-review-decisions-coordinator.md#L218-L226)がある。これは要求権限の方針であり、個人・Organizationの管理権限照合がその条件で成立するかは、今回の文書照合では検証していない。

**設計に回せる点** CLIのコマンド名、署名・保存の実装方式、Markdownテンプレートの見出し、画面内の配置、グラフの表示上限は、対応環境や失敗時の動作を決めた後に設計で詰められる。

### 9. 受け入れシナリオの追加案

| 場面 | 検査する結果、または決める必要がある結果 |
| --- | --- |
| WebでMarkdownを取り込み、残した候補をCLIで再開する | [当初の入口で承認](../../../../requirements/17-second-release.md#markdownからの依頼作成)の「入口」を候補単位で定義する。別候補の承認や提案採用から、[未承認Requestの存在や会話](../../../../requirements/03-request-contract.md#L128-L140)を推測できない。 |
| 独立した未割当TaskにWebとCLIから同時に申し込む | 一人だけが受領する。先に他人へ割り当てられた場合は、通常の担当変更権限がある人でも引受け操作で上書きしない。選択後にRunnerが切断されても割当だけ残さない。 |
| 同じTaskで、手順の改訂前と改訂後に同じ問題が起き、翌日再送された | [出典リンク](../../../../requirements/17-second-release.md#aiからの提案ページ)は1本、独立した差し戻しは2件とする案。再送を数えず、改訂版の使用を証明できる発生にだけ再発を表示する。基準コミットだけで実際の使用版を特定できない場合も試す。 |
| 改善解析の開始後にAdmin権限を失う | [Taskを前提にしたAIへの情報提供](../../../../requirements/09-interface-and-artifacts.md#L150-L162)を解析ジョブでどう制限するか、読取りと提案保存の認可をいつ確認するかを定める。別Projectや未承認会話を入力に含めない。 |
| PRは作成済みだが結果通知または監査保存だけに失敗する | [旧Executionからの更新拒否](../../../../requirements/03-request-contract.md#L58-L62)を守り、[現在の接続で実状態を照合](../../../../requirements/09-interface-and-artifacts.md#L117-L123)してPRを1件に保つ。監査の未保存を誰が検知し、どう補完するかを決める。DBエラーの分類を適用するAPI範囲も明示する。現行Workflow `git_operation_report.rs:39–51` は監査と受領確認を同じトランザクションで扱う。 |
| WebとAPIの下書きを同じ版から作成し、Webの確定後にAPIを開く | 先に確定したWebの内容を巻き戻さない。APIだけを確定できる条件を示す。解析失敗時は以前の有効なグラフと新しい失敗を区別し、未対応言語の汎用解析と混同しない。 |

### 10. 文書検査が想定する範囲と現在のID

[目次](../../../../requirements/README.md#L19)はAC-22までだが、[12](../../../../requirements/12-acceptance-scenarios.md#L291-L303)と[対応表](../../../../implementation-tasks/13-decisions/TRACEABILITY.md#L58)にはAC-23がある。AC-23は `REQ-12-20-24`、共通の安全確認は `REQ-12-20-23` である。[13](../../../../requirements/13-decisions.md#L41-L55)にはA-25とB-09もある。awop-ops `03a9fee61e` の作業ツリーの `tools/awop-ops/src/traceability/` は `registry.rs:255` がAC-22、`mapping.rs:13` がA-24、`open.rs:53` がB-08までを想定する。

検査はこのほかに既存Ticketの重複依存・循環、決定とTicketの対応漏れも報告した。個々の依存の正否は今回のレビュー範囲外。検査に合わせて既存IDを振り直したり、要件を削ったりしない。

## Follow-up

1. 先に§1〜6で結論が分かれる場面を決め、決定済みの方針と今回の提案を分けて第15章へ反映する。
2. 01〜02にサービス境界と権限、03〜04に依頼・計画・改善・完了、05〜07にRunner・受領・競合と再開、08〜09に解析・本文・画面・記録、10〜11に運用と公開条件をまとめる。横断説明とADRの変更点を合わせる。
3. 12に正常系と失敗時の受け入れ例、13に採用方針と保留理由を残し、既存IDを保って対応表・検査側と照合する。[14の将来構想と保留項目](../../../../archive/requirements/requirements-phase-2-draft.md#L3-L14)は今回の公開条件に含めない。第15章にはリリース固有の範囲・移行・公開条件と各章への参照を残す案が適している。
