# 04 シーケンス図

**第2リリース** ｜ [詳細設計の目次](../README.md) ｜ [HTML版](./awop-sequence-design-release-2.html) ｜ [PDF版](./awop-sequence-design-release-2.pdf)

[処理別の索引](#処理別の索引) ｜ [確定後の処理と復旧の索引](#確定後の処理と復旧の索引)

## 相談から計画の確定まで

図は上から下へ読みます。矢印は要求や応答、枠は各主体の処理です。ここでは依頼者がWebで相談し、本人のRunnerで計画を立てるAI（Supervisor）が案を作ります。

![依頼者の相談から、契約案の確認、本人による承認、依頼者のRunnerでの計画作成、参加者への共有まで。](../diagrams/seq-plan.svg)

### 途中で条件が変わった場合

| 条件 | 次の処理 |
| --- | --- |
| 承認前に契約が更新された | 古い版での承認を受け付けず、相談を始めた入口で最新の版を確認する |
| 計画に調査が必要 | 調査と実装を分けて作成。調査したRunnerのSupervisorがまとめた更新案を契約と照合し、実装に反映する |
| 同じ契約で再調査 | 実装を残して新しい調査を紐づける。再調査の完了と反映の両方を待つ |
| 変更が不要と判明 | 変更不要の根拠と検証方法を実装に反映。受領後に検証と評価を行う |

承認後も相談の原文と回答は非公開です。参加者には承認済みの契約、チケットと依存関係、共有した成果物を示します。

**参照** [計画の作成](../../basic-design/03-request-and-assignment.md#非公開の相談から実行計画へ) ｜ [依頼と承認の操作](../api/README.md#依頼と承認の操作) ｜ [AC-01](../../requirements/12-acceptance-scenarios.md#ac-01-requestの非公開と公開) ｜ [AC-16](../../requirements/12-acceptance-scenarios.md#ac-16-explore-taskの正常終了) ｜ [AC-19](../../requirements/12-acceptance-scenarios.md#ac-19-supervisorの実行先) ｜ [AC-24](../../requirements/12-acceptance-scenarios.md#ac-24-markdownからの依頼作成)

## 受領と実行指示

Webは、未割当から引き受ける場合も自分の担当を受領する場合も、受領専用APIを1回呼びます。他の人への割当と解除には担当者変更APIを使い、受領を開始しません。

![Webから本人が実行先を指定。Control Planeが担当と実行枠、変更範囲を確保し、本人のRunnerに指示。実行結果を有効な実行と照合する。](../../basic-design/diagrams/05-claim-sequence.svg)

| 確定時の状況 | 処理と利用者に返す結果 |
| --- | --- |
| 別の人が先に受領 | 後の受領を拒否し、最新の担当と状態を表示。後の人の実行枠を消費しない |
| 選択後に切断・競合 | 自己割当を含む受領処理を取り消す。理由を示し、別のRunnerへ自動で切り替えない |
| 保存結果が不明・応答が届かない | 操作と受領、実行IDを照合。成否が分かるまで再送しない。既に受領済みならその実行を表示する |
| 調査結果の反映待ち | 実装を開始せず、理由と先行チケットを表示。他の独立した作業は選べる |

### Local Runnerの対話で受領する場合

本人が対象を明確に指定し、引き受ける意思が明らかなら、追加の最終確認は不要です。実行先は対話中のRunnerに限ります。単なる候補の照会では状態を変えません。

**参照** [画面からの受領](../ui/README.md#ボードからチケットを引き受ける) ｜ [受領の記録](../database/README.md#受領を確定するトランザクション) ｜ [担当変更と受領](../api/README.md#担当変更と受領) ｜ [AC-03](../../requirements/12-acceptance-scenarios.md#ac-03-二重受領の防止) ｜ [AC-06](../../requirements/12-acceptance-scenarios.md#ac-06-taskの明示担当と受領権限) ｜ [AC-07](../../requirements/12-acceptance-scenarios.md#ac-07-依存待ちと別task) ｜ [AC-25](../../requirements/12-acceptance-scenarios.md#ac-25-候補の順序と実行先)

## 追加修正と契約の再承認

再承認の通知を受けた担当者は、Webの詳細か受領時のAI CLIから、自分のRunner上のSupervisorと計画を見直します。結果は同じ入口で確認します。

![チケット全体を待機にし、依頼者が契約を再承認。通知を受けた担当者が計画の見直しを始め、同じ入口で結果を確認する。契約・計画と再開条件を照合後、新しい実行で自動再開する。](../diagrams/seq-revision.svg)

| 状況 | 止める範囲と再開条件 |
| --- | --- |
| 契約内で変更箇所を追加 | 追加箇所と判断に依存する処理を止める。理由と変更案を担当者本人がWebで確認。承認後に競合を再確認し、範囲を確保する |
| 目的・受け入れ条件・許可範囲の変更 | チケット全体を止める。再承認と担当者の見直し後、同じRunnerで旧実行の停止と作業状態を確認。権限・競合・予約などの条件がそろえば新しい実行を1件だけ自動で開始。手動のみ可能なら「再開可能」と表示 |
| 判断材料の不足・仕様の競合 | 再提出条件を判断履歴に残す。画面とAPIの前提が異なる場合など、リポジトリをまたぐ競合も判断が確定するまで後続を止める。期限だけで承認しない |

### 評価で不合格が続く場合

初回実装を除く自動修正は3回までです。再び不合格なら待機します。担当者本人がWebで修正を指示すると、直後の修正を含めて新たに最大3回進められます。質問、同じ指示の再送、指摘内容の変更では回数を戻しません。

**参照** [範囲追加](../../requirements/07-conflict-and-gates.md#111-同じ責務内の範囲変更) ｜ [自動修正](../../requirements/04-workflow.md#710-自動修正と担当者の判断) ｜ [AC-04](../../requirements/12-acceptance-scenarios.md#ac-04-仕様競合) ｜ [AC-05](../../requirements/12-acceptance-scenarios.md#ac-05-apiの協調変更) ｜ [AC-11](../../requirements/12-acceptance-scenarios.md#ac-11-human-gateのエスカレーション) ｜ [AC-22](../../requirements/12-acceptance-scenarios.md#ac-22-human-gateの差し戻し) ｜ [AC-26](../../requirements/12-acceptance-scenarios.md#ac-26-自動修正と担当者の再指示) ｜ [AC-28](../../requirements/12-acceptance-scenarios.md#ac-28-範囲追加と契約変更)

## 通信断からの再開

サーバーが通信断を検知する時刻と、端末が実行を止める時刻は一致しません。図は通信が戻らず、端末側でも処理を止めた後に同じRunnerが接続する場合です。

![Control PlaneとLocal Runnerで別々に期限を判定し、同じ端末の再接続後に旧実行の停止と作業記録を照合してから新しい実行を許可する。](../diagrams/seq-reconnect.svg)

| 起点と経過時間 | 判断する主体と処理 |
| --- | --- |
| 通常は10秒間隔 | Runnerが生存確認を送る。実行中は実行枠の使用権を更新 |
| 最後の生存確認から30秒 | Control Planeがオフラインと表示。実行中のチケットを待機にし、担当と変更範囲を保持 |
| 使用権の更新に60秒間失敗 | Runnerが開発ツールと実行中のコマンドの停止を開始 |
| 停止開始から30秒以内 | Runnerが再開用の記録を保存。正常停止できず残る処理は期限後に強制終了 |

同じRunnerで作業ツリー、保存した進捗、手元とリモートのGit状態を照合します。安全ならチケットとRunnerのIDを維持し、セッションと実行のIDを更新します。成否不明のテストはやり直せますが、Pushの成否が不明なら照合まで先に進めません。

**参照** [再開条件](../../basic-design/06-runner-and-maps.md#通信断と同じ作業の再開) ｜ [結果の照合](../database/README.md#実行指示と結果の突き合わせ) ｜ [AC-08](../../requirements/12-acceptance-scenarios.md#ac-08-runner切断) ｜ [AC-17](../../requirements/12-acceptance-scenarios.md#ac-17-backup復元後の旧実行拒否) ｜ [AC-37](../../requirements/12-acceptance-scenarios.md#ac-37-git操作の再送と監査)

## 検証した変更の統合

担当者のRunnerが、検証と評価に合格した変更の取り込みを確認します。通常のプロジェクトではコミット、Push、ドラフトPR作成の自動実行を個別に設定でき、初期値はすべてオフです。

![Runnerが検証済みの変更をコミットし、PushしてドラフトPRを作成。オフラインならREVIEWのまま再接続後に再確認。追跡中のPRで確認できないときはWAITINGとし、担当者が統合先を指定。](../diagrams/seq-integration.svg)

| 確認点 | 先へ進めない場合 |
| --- | --- |
| コミット前 | コード、契約、影響範囲が検証時と異なれば検証と評価をやり直す |
| Push・PR作成後 | 結果が不明なら後続を止め、ブランチとPRを照合。本人の再開指示後に最初の未完了段階から進める |
| Runnerがオフライン | レビュー中（`REVIEW`）のまま、再接続後に統合を確認する |
| 追跡中のPRで確認できない | 待機中（`WAITING`）に移り、担当者が対象リポジトリとPR番号またはコミットSHAを指定。候補は自動探索しない |
| 指定後 | Runnerが基準ブランチへの取り込み、検証済み変更との一致、取り消しの有無を確認。照合できなければ待機を維持し、理由を示す |

Finalizerは自動マージしません。ドラフトPRの作成後はレビュー中です。統合確認後、差分、検証記録、確認済みの影響範囲が一致する箇所だけ構成マップを更新します。

**参照** [完了条件](../../basic-design/04-workflow.md#検証記録と変更の統合条件) ｜ [構成マップの更新](../../requirements/08-maps.md#135-増分更新) ｜ [AC-02](../../requirements/12-acceptance-scenarios.md#ac-02-requestからdoneまで) ｜ [AC-12](../../requirements/12-acceptance-scenarios.md#ac-12-構成マップの増分更新) ｜ [AC-13](../../requirements/12-acceptance-scenarios.md#ac-13-finalizer) ｜ [AC-14](../../requirements/12-acceptance-scenarios.md#ac-14-remote基準branchとdone) ｜ [AC-37](../../requirements/12-acceptance-scenarios.md#ac-37-git操作の再送と監査)

## 改善提案の採用と報告

採用すると自分たちのプロジェクトに依頼ができます。AWOPへの報告は別の操作です。図は運営が問い合わせを受け付ける場合です。

![管理者が内容を確認して報告を確定し、収集時に取消しと削除状態を照合。AWOP側で一度だけ受け付けた結果を元の提案に反映する。](../diagrams/seq-feedback.svg)

| 操作の競合 | 先に確定した結果 |
| --- | --- |
| 管理者2人が同じ提案を採用 | 最初の管理者を依頼者として非公開の依頼を1件だけ作成。もう一人には「採用済み」とだけ表示 |
| 収集より先に取消しが確定 | 収集せず、本文を編集可能に戻す。再報告には再確認が必要 |
| 取消しより先に受付が確定 | 受付は1回だけ。以後の取消しを拒否。報告者が引き続き参加していれば本人に通知 |
| プロジェクトの削除保留 | 収集を停止。削除が完了したら未収集分を削除し、受付済みの報告元を「削除済みのProject」に置換 |

報告確定時に元の提案の本文4項目を固定します。送るのはAWOPの手順名、症状、改善案、報告時点のプロジェクト名です。確認方法、報告者情報、会話やコードは含めません。

**参照** [改善提案](../../requirements/15-improvement-proposals.md) ｜ [報告と受付](../../requirements/16-awop-feedback.md) ｜ [AC-32](../../requirements/12-acceptance-scenarios.md#ac-32-改善解析と提案の採用) ｜ [AC-33](../../requirements/12-acceptance-scenarios.md#ac-33-報告の取消しと受付) ｜ [AC-35](../../requirements/12-acceptance-scenarios.md#ac-35-削除保留とバックアップ)

## 処理別の索引

矢印は処理の受け渡し、破線は結果の返却です。枠の中に各主体が行う処理を示します。横方向はそれぞれの役割、縦方向は処理の順序を表します。

| 処理 | 主な画面 |
| --- | --- |
| [招待の確認と参加](#招待の確認と参加) | [UI-01](../ui/README.md#ui-01-ログインと招待の受諾)・[UI-02](../ui/README.md#ui-02-本人メニューと参加先の切り替え)・[UI-17](../ui/README.md#ui-17-プロジェクトの参加者と役割) |
| [非公開リポジトリの連携](#非公開リポジトリの連携) | [UI-17](../ui/README.md#ui-17-プロジェクトの参加者と役割)・[UI-18](../ui/README.md#ui-18-リポジトリの連携と自動操作) |
| [Runnerの登録から受領可能まで](#runnerの登録から受領可能まで) | [UI-15](../ui/README.md#ui-15-本人のrunnerと登録)・[UI-16](../ui/README.md#ui-16-開発コンテナの登録と置き換え) |
| [コンテナを作り直したときの登録](#コンテナを作り直したときの登録) | [UI-15](../ui/README.md#ui-15-本人のrunnerと登録)・[UI-16](../ui/README.md#ui-16-開発コンテナの登録と置き換え) |
| [Markdownから依頼を選ぶ](#markdownから依頼を選ぶ) | [UI-03](../ui/README.md#ui-03-概要と本人の担当)・[UI-04](../ui/README.md#ui-04-自分の依頼と下書き)・[UI-05](../ui/README.md#ui-05-markdownの取り込みと契約の確認) |
| [中止した調査のやり直し](#中止した調査のやり直し) | [UI-06](../ui/README.md#ui-06-初期計画と調査の反映)・[UI-09](../ui/README.md#ui-09-チケット詳細と関係図) |
| [候補の照会と実行先の選択](#候補の照会と実行先の選択) | [UI-07](../ui/README.md#ui-07-チケットボードと優先度)・[UI-08](../ui/README.md#ui-08-実行先の選択と受領) |
| [仕様の競合と順番待ちの解除](#仕様の競合と順番待ちの解除) | [UI-07](../ui/README.md#ui-07-チケットボードと優先度)・[UI-09](../ui/README.md#ui-09-チケット詳細と関係図)・[UI-11](../ui/README.md#ui-11-承認の受信箱と判断) |
| [判断の差し戻しと再提出](#判断の差し戻しと再提出) | [UI-07](../ui/README.md#ui-07-チケットボードと優先度)・[UI-09](../ui/README.md#ui-09-チケット詳細と関係図)・[UI-11](../ui/README.md#ui-11-承認の受信箱と判断) |
| [コメントから追加範囲を承認する](#コメントから追加範囲を承認する) | [UI-10](../ui/README.md#ui-10-コメントと追加範囲の承認)・[UI-11](../ui/README.md#ui-11-承認の受信箱と判断)・[UI-12](../ui/README.md#ui-12-自動修正の上限と再指示)・[UI-26](../ui/README.md#ui-26-契約の再承認と計画の見直し) |
| [自動修正の上限と本人の再指示](#自動修正の上限と本人の再指示) | [UI-10](../ui/README.md#ui-10-コメントと追加範囲の承認)・[UI-11](../ui/README.md#ui-11-承認の受信箱と判断)・[UI-12](../ui/README.md#ui-12-自動修正の上限と再指示)・[UI-26](../ui/README.md#ui-26-契約の再承認と計画の見直し) |
| [工程ごとの確認手順と実行結果](#工程ごとの確認手順と実行結果) | [UI-10](../ui/README.md#ui-10-コメントと追加範囲の承認)・[UI-11](../ui/README.md#ui-11-承認の受信箱と判断)・[UI-12](../ui/README.md#ui-12-自動修正の上限と再指示)・[UI-26](../ui/README.md#ui-26-契約の再承認と計画の見直し) |

**参照** [確定後の処理と復旧の索引](#確定後の処理と復旧の索引)

## 確定後の処理と復旧の索引

既読、取消し、再解析などは、どの時点の状態で結果が決まるかを示します。図の下の表で、順序が変わったときや処理が途中で止まった場合を確認できます。

| 処理 | 主な画面 |
| --- | --- |
| [担当者がチケットを開くまでの未読](#担当者がチケットを開くまでの未読) | [UI-26](../ui/README.md#ui-26-契約の再承認と計画の見直し)・[UI-27](../ui/README.md#ui-27-未読の表示とチケットを開く操作) |
| [中止処理でリモートに変更が残る場合](#中止処理でリモートに変更が残る場合) | [UI-13](../ui/README.md#ui-13-成果物と検証結果の確認)・[UI-14](../ui/README.md#ui-14-中止処理と変更の扱い) |
| [ドラフトPR作成の結果を受け取れない場合](#ドラフトpr作成の結果を受け取れない場合) | [UI-13](../ui/README.md#ui-13-成果物と検証結果の確認)・[UI-14](../ui/README.md#ui-14-中止処理と変更の扱い) |
| [初回解析の開始とやり直し](#初回解析の開始とやり直し) | [UI-19](../ui/README.md#ui-19-初回解析と一括再解析)・[UI-20](../ui/README.md#ui-20-構成マップとコードグラフ) |
| [二つのリポジトリを一括再解析する](#二つのリポジトリを一括再解析する) | [UI-19](../ui/README.md#ui-19-初回解析と一括再解析)・[UI-20](../ui/README.md#ui-20-構成マップとコードグラフ) |
| [統合後のマップの増分更新](#統合後のマップの増分更新) | [UI-19](../ui/README.md#ui-19-初回解析と一括再解析)・[UI-20](../ui/README.md#ui-20-構成マップとコードグラフ) |
| [過去のマップからファイルを開く](#過去のマップからファイルを開く) | [UI-19](../ui/README.md#ui-19-初回解析と一括再解析)・[UI-20](../ui/README.md#ui-20-構成マップとコードグラフ) |
| [過去のチケットをまとめて改善解析する](#過去のチケットをまとめて改善解析する) | [UI-21](../ui/README.md#ui-21-過去の作業の改善解析)・[UI-22](../ui/README.md#ui-22-改善提案の採用と見送り) |
| [報告の取消しと受付が重なった場合](#報告の取消しと受付が重なった場合) | [UI-23](../ui/README.md#ui-23-awopへの報告と取消し)・[UI-24](../ui/README.md#ui-24-お問い合わせと本体の改善) |
| [お問い合わせを本体の改善に結び付ける](#お問い合わせを本体の改善に結び付ける) | [UI-23](../ui/README.md#ui-23-awopへの報告と取消し)・[UI-24](../ui/README.md#ui-24-お問い合わせと本体の改善) |
| [削除保留と管理者の再試行](#削除保留と管理者の再試行) | [UI-25](../ui/README.md#ui-25-プロジェクト削除の確認と保留) |
| [削除前の保存世代から復元する](#削除前の保存世代から復元する) | [UI-25](../ui/README.md#ui-25-プロジェクト削除の確認と保留) |

**参照** [処理別の索引](#処理別の索引)

## 招待の確認と参加

招待先のメールを受け取れることと、ログインしたアカウントの両方を確認します。メールの受信者がコードを入力するまでは参加を確定しません。

![招待を開いた人、Control Plane、GitHubの間の処理。招待URLを開く。ログインの本人確認。GitHubの数値ID。招待の状態と有効期間を照合。招待先でコードを確認。コードを入力して受諾。発行者の権限と未使用を再確認。所属と役割を確定。](../diagrams/seq-r2-invitation.svg)

| 条件 | 分岐と確定する結果 |
| --- | --- |
| 招待を開いた時点 | 参加先の名称と内部情報はまだ表示しない。招待は7日間、確認コードは発行後10分間有効。コード再発行時は旧コードを無効にする。 |
| 同じ招待を同時に受諾 | 最初の1人だけが参加できる。拒否・取消し・期限切れ・発行者の管理権限喪失でも所属を作らない。 |

**参照** [UI-01](../ui/README.md#ui-01-ログインと招待の受諾)・[UI-02](../ui/README.md#ui-02-本人メニューと参加先の切り替え)・[UI-17](../ui/README.md#ui-17-プロジェクトの参加者と役割) ｜ [招待と確認コード](../database/README.md#物理er図-招待と確認コード) ｜ [入出力](../api/README.md#操作設計-ログインと参加) ｜ [認証と参加](../../requirements/02-project-access.md#42-認証と参加) ｜ [AC-20](../../requirements/12-acceptance-scenarios.md#ac-20-メール招待) ｜ [AC-31](../../requirements/12-acceptance-scenarios.md#ac-31-github-appと本人の権限) ｜ [AC-36](../../requirements/12-acceptance-scenarios.md#ac-36-配布とセッションの失効)

## 非公開リポジトリの連携

対象のリポジトリについて、GitHub Appの導入先と本人の権限をそれぞれ確認します。既存のプロジェクトに追加する例です。

![管理者のWeb、Control Plane、GitHubの間の処理。対象と基準ブランチを指定。プロジェクトの管理権限を確認。Appの対象と権限を照会。対象へのアクセス可否。本人の権限を照会。アカウントと権限。本人の数値IDと有効性を再確認。登録結果と初回解析の状態。](../diagrams/seq-r2-repository.svg)

| 条件 | 分岐と確定する結果 |
| --- | --- |
| 権限が不足 | 登録も初回解析も始めない。組織の初回連携では対象リポジトリの管理権限も調べる。 |
| 更新に失敗 | AWOPへのログインは維持し、連携時に再認可を案内。別の数値IDには引き継がない。ログアウト後に届いた成功応答で元のセッションを戻さない。 |

**参照** [UI-17](../ui/README.md#ui-17-プロジェクトの参加者と役割)・[UI-18](../ui/README.md#ui-18-リポジトリの連携と自動操作) ｜ [プロジェクトと所属](../database/README.md#データベース設計方針) ｜ [入出力](../api/README.md#操作設計-参加者とリポジトリの管理) ｜ [GitHub認証と非公開リポジトリの連携](../../requirements/17-second-release.md#github認証と非公開リポジトリの連携) ｜ [AC-20](../../requirements/12-acceptance-scenarios.md#ac-20-メール招待) ｜ [AC-23](../../requirements/12-acceptance-scenarios.md#ac-23-project-repository所有と公平な負荷境界) ｜ [AC-31](../../requirements/12-acceptance-scenarios.md#ac-31-github-appと本人の権限) ｜ [AC-10](../../requirements/12-acceptance-scenarios.md#ac-10-private-repository)

## Runnerの登録から受領可能まで

初回は本人がWebでRunner名を入力し、登録コードを発行します。コンテナ内のRunner CLIで接続先とコードを入力し、本人がリポジトリの実行を許可します。ローカルパスは端末内に保存します。

![本人がWebでRunner名を入力して発行したコードでコンテナ内のRunnerを登録。受領停止のまま本人がCLIで対象を選択して実行を許可。設定を保存し、接続と実行準備を確認後に受領可能になる。](../diagrams/seq-r2-pair.svg)

| 条件 | 分岐と確定する結果 |
| --- | --- |
| 初回の許可と受領の切り替え | ローカル設定の保存と接続・実行準備の確認が済むまで受領停止。以後はWebで新規受領を一時停止・再開できる。 |
| 開発コンテナの実行準備 | [Runner・AI・テストを分けて起動](../infrastructure/README.md#開発コンテナでの実行制限)し、登録の一致と工程別の読み書き・通信制限を確認する。隔離できない場合は受領を開始しない。 |
| 同じ設定を使う別の開発者 | 本人ごとにペアリングし、所有者の違う端末として扱う。ほかの人の作業は引き受けられない。 |

**参照** [UI-15](../ui/README.md#ui-15-本人のrunnerと登録)・[UI-16](../ui/README.md#ui-16-開発コンテナの登録と置き換え) ｜ [Runnerの登録](../database/README.md#物理er図-runnerの登録と所有者) ｜ [入出力](../api/README.md#操作設計-runnerの登録と入れ替え) ｜ [devコンテナ内のRunner](../../requirements/17-second-release.md#devコンテナ内のrunner) ｜ [AC-30](../../requirements/12-acceptance-scenarios.md#ac-30-runnerの導入と更新) ｜ [AC-08](../../requirements/12-acceptance-scenarios.md#ac-08-runner切断)

## コンテナを作り直したときの登録

Webの一覧で旧Runnerの「置き換え」を選びます。入力済みの名前は変更できます。接続先とコードを新しいコンテナで入力し、登録後に実行許可を取り直します。

![本人のWebで旧Runnerと名前を指定。Control Planeが発行したコードと接続先を新しいコンテナで入力。所有と名前を確認し、新規登録と旧登録の失効を同時に確定。](../diagrams/seq-r2-replace.svg)

| 条件 | 分岐と確定する結果 |
| --- | --- |
| 登録が成立しない | 旧登録を維持。別の端末を追加するだけなら置換対象を指定しない。成功時も旧実行の履歴を保ち、旧端末の結果や作業を新しい端末に移さない。 |
| 同じ環境の再起動 | 元のIDで接続し、一時停止を維持。中断した作業は作業ツリー、チェックポイント、操作履歴を照合し、新しい実行で再開する。中止済みなら再開しない。 |

**参照** [UI-15](../ui/README.md#ui-15-本人のrunnerと登録)・[UI-16](../ui/README.md#ui-16-開発コンテナの登録と置き換え) ｜ [Runnerの登録](../database/README.md#物理er図-runnerの登録と所有者) ｜ [入出力](../api/README.md#操作設計-runnerの登録と入れ替え) ｜ [devコンテナ内のRunner](../../requirements/17-second-release.md#devコンテナ内のrunner) ｜ [AC-30](../../requirements/12-acceptance-scenarios.md#ac-30-runnerの導入と更新) ｜ [AC-08](../../requirements/12-acceptance-scenarios.md#ac-08-runner切断)

## Markdownから依頼を選ぶ

複数の要望が一つのファイルに入っている例です。候補の選択と、作成した契約案の承認は別の操作です。

![依頼者のWeb、Control Plane、依頼者のRunnerの間の処理。Markdownを取り込む。相談内容を本人の端末へ。複数の依頼候補。本人だけに候補を提示。使う候補を一つ選ぶ。ほかの候補は非公開のまま保存。目的と条件の訂正を渡す。選んだ依頼の契約案。本人に承認を求める。](../diagrams/seq-r2-markdown.svg)

| 条件 | 分岐と確定する結果 |
| --- | --- |
| 未選択の候補 | 計画を作らない。本人だけが後から相談を再開できる。保存から30日後に削除し、承認済みの契約には影響させない。 |
| Runnerで相談を開始 | その対話で本人が内容を訂正し、対象の契約案を確認して承認。参加者に共有する範囲に本人の会話や回答を含めない。 |

**参照** [UI-03](../ui/README.md#ui-03-概要と本人の担当)・[UI-04](../ui/README.md#ui-04-自分の依頼と下書き)・[UI-05](../ui/README.md#ui-05-markdownの取り込みと契約の確認) ｜ [保存期限](../database/README.md#データの保持と削除) ｜ [入出力](../api/README.md#操作設計-依頼候補の保存と承認) ｜ [Markdownからの依頼作成](../../requirements/17-second-release.md#markdownからの依頼作成) ｜ [AC-01](../../requirements/12-acceptance-scenarios.md#ac-01-requestの非公開と公開) ｜ [AC-24](../../requirements/12-acceptance-scenarios.md#ac-24-markdownからの依頼作成)

## 中止した調査のやり直し

契約の範囲は変えず、調査をやり直す例です。実装のチケットを残したまま、新しい調査の結果を待ちます。

![計画の確認者、Control Plane、調査側のRunnerの間の処理。先行する調査が中止。依存する実装は待機。同じ範囲で依頼を継続。新しい調査を元の実装に紐づけ。受領した調査を実行。調査の結果と根拠。実装は結果の反映待ち。Supervisorの更新案。契約と照合して実装に反映。ほかの条件も満たせば受領可能。](../diagrams/seq-r2-investigate.svg)

| 条件 | 分岐と確定する結果 |
| --- | --- |
| 実装の変更が不要 | 変更不要とする根拠と検証方法を反映し、受領した実装で検証と評価を行う。調査だけで実装を完了させない。 |
| 契約の変更が必要 | 元の範囲で続行しない。依頼者の再承認と計画の見直しを待つ。無関係のチケットの受領は妨げない。 |

**参照** [UI-06](../ui/README.md#ui-06-初期計画と調査の反映)・[UI-09](../ui/README.md#ui-09-チケット詳細と関係図) ｜ [版と依存関係](../database/README.md#依頼からチケットまでの版管理) ｜ [入出力](../api/README.md#操作設計-調査と実装の依存関係) ｜ [承認後の初期計画](../../requirements/17-second-release.md#承認後の初期計画) ｜ [AC-07](../../requirements/12-acceptance-scenarios.md#ac-07-依存待ちと別task) ｜ [AC-16](../../requirements/12-acceptance-scenarios.md#ac-16-explore-taskの正常終了) ｜ [AC-19](../../requirements/12-acceptance-scenarios.md#ac-19-supervisorの実行先)

## 候補の照会と実行先の選択

実行先は名前で選び、受領専用APIにはRunner IDを送ります。候補が1台なら、そのRunner名を表示してIDを送ります。確定後の指示取得で受領を繰り返しません。

![本人のWeb、Control Plane、選択したRunnerの間の処理。着手可能な候補を照会。担当・依存・実行可否で選別。本人の担当、次に未割当。Runner IDを添えて受領専用APIを呼ぶ。担当・接続・空き・競合を再確認。必要な自己割当、受領、実行先を同時に確定。作業指示を取得。確定した実行の指示。担当と実行先を表示。](../diagrams/seq-r2-pick.svg)

| 条件 | 分岐と確定する結果 |
| --- | --- |
| 同じ区分の並び | 優先度が同じなら他の人の作業を待たせているものを先にし、さらに同じなら先着順。同じ対象の順番待ちは追い越せない。 |
| 選択後に切断 | 割当だけを残さず、別の端末に自動で切り替えない。Runnerの対話から指示するときは対話中の端末だけを対象とする。 |

**参照** [UI-07](../ui/README.md#ui-07-チケットボードと優先度)・[UI-08](../ui/README.md#ui-08-実行先の選択と受領) ｜ [受領と予約](../database/README.md#受領を確定するトランザクション) ｜ [入出力](../api/README.md#操作設計-受領候補と実行先) ｜ [次に着手するチケットの提案](../../requirements/17-second-release.md#次に着手するチケットの提案) ｜ [AC-03](../../requirements/12-acceptance-scenarios.md#ac-03-二重受領の防止) ｜ [AC-06](../../requirements/12-acceptance-scenarios.md#ac-06-taskの明示担当と受領権限) ｜ [AC-25](../../requirements/12-acceptance-scenarios.md#ac-25-候補の順序と実行先)

## 仕様の競合と順番待ちの解除

同じファイルを使うために順番を待つ場合と、二つの仕様が両立しない場合を区別します。図は判断が必要な後者の例です。

![判断する人、Control Plane、担当者のRunnerの間の処理。変更対象と根拠を報告。先行する計画と仕様を照合。競合箇所の変更を停止。該当する判断と根拠を提示。採用する仕様を回答。契約・依存・現在の予約を再確認。変更できる範囲を確保。条件が整った処理を再開。](../diagrams/seq-r2-conflict.svg)

| 条件 | 分岐と確定する結果 |
| --- | --- |
| 同じ対象への書き込み | 先行する変更の予約が外れた時点で順番と競合を再判定する。未解決の仕様競合があれば、先行作業が終わっても進めない。 |
| 画面とAPIの前提が違う | リポジトリが分かれていても連携する操作と入出力を照合する。契約が変わる場合は依頼者が新しい版を承認する。 |

**参照** [UI-07](../ui/README.md#ui-07-チケットボードと優先度)・[UI-09](../ui/README.md#ui-09-チケット詳細と関係図)・[UI-11](../ui/README.md#ui-11-承認の受信箱と判断) ｜ [競合の記録](../database/README.md#物理er図-待ち順と競合の判定) ｜ [入出力](../api/README.md#操作設計-競合と待機の解除) ｜ [判定までの流れ](../../requirements/07-conflict-and-gates.md#102-判定までの流れ) ｜ [AC-04](../../requirements/12-acceptance-scenarios.md#ac-04-仕様競合) ｜ [AC-05](../../requirements/12-acceptance-scenarios.md#ac-05-apiの協調変更) ｜ [AC-15](../../requirements/12-acceptance-scenarios.md#ac-15-conflict-engineの判定境界) ｜ [AC-23](../../requirements/12-acceptance-scenarios.md#ac-23-project-repository所有と公平な負荷境界) ｜ [AC-11](../../requirements/12-acceptance-scenarios.md#ac-11-human-gateのエスカレーション) ｜ [AC-22](../../requirements/12-acceptance-scenarios.md#ac-22-human-gateの差し戻し)

## 判断の差し戻しと再提出

追加の技術範囲を承認するための根拠が不足した例です。回答に依存する作業を止め、同じ承認案件の中に必要な作業と判断の経緯を残します。

![現在の承認者、Control Plane、Supervisorの間の処理。不足情報と再提出条件を指定。判断に依存する作業は待機。必要な作業と根拠を伝達。調査または承認済みの実装案。契約と実行可能な範囲を確認。対応する作業の完了を伝達。根拠を添えて同じ案件を再提出。同じ承認者に判断を依頼。](../diagrams/seq-r2-gate.svg)

| 条件 | 分岐と確定する結果 |
| --- | --- |
| 再提出したとき | 承認、却下、再度の差し戻し、他の承認者への引き継ぎを選べる。提出だけでは承認しない。未承認の変更は先に実行しない。 |
| 判断を引き継ぐとき | 理由、選択肢、影響、推奨案と根拠を残し、同じ案件の承認者と履歴を更新。完全に停止する場合は作業ツリーとチェックポイントを保ち実行枠を解放。 |

**参照** [UI-07](../ui/README.md#ui-07-チケットボードと優先度)・[UI-09](../ui/README.md#ui-09-チケット詳細と関係図)・[UI-11](../ui/README.md#ui-11-承認の受信箱と判断) ｜ [競合の記録](../database/README.md#物理er図-待ち順と競合の判定) ｜ [入出力](../api/README.md#操作設計-競合と待機の解除) ｜ [判定までの流れ](../../requirements/07-conflict-and-gates.md#102-判定までの流れ) ｜ [AC-04](../../requirements/12-acceptance-scenarios.md#ac-04-仕様競合) ｜ [AC-05](../../requirements/12-acceptance-scenarios.md#ac-05-apiの協調変更) ｜ [AC-15](../../requirements/12-acceptance-scenarios.md#ac-15-conflict-engineの判定境界) ｜ [AC-23](../../requirements/12-acceptance-scenarios.md#ac-23-project-repository所有と公平な負荷境界) ｜ [AC-11](../../requirements/12-acceptance-scenarios.md#ac-11-human-gateのエスカレーション) ｜ [AC-22](../../requirements/12-acceptance-scenarios.md#ac-22-human-gateの差し戻し)

## コメントから追加範囲を承認する

Runner上のAIが契約内で追加のファイル変更が必要だと判断したとき、現状、今の範囲で対応できない理由、ファイルごとのリポジトリ名・相対パス・修正内容をチケットに記録し、コメントに承認依頼を紐づけます。通常のコメント投稿だけでは作業は進みません。

![Runner上のAIが追加対象と依存作業を止め、対象と理由を記録したコメントに承認依頼を紐づける。担当者がWebで承認した後、Control Planeが契約と競合を再確認し、追加範囲を確保する。](../diagrams/seq-r2-scope.svg)

| 条件 | 分岐と確定する結果 |
| --- | --- |
| 追加対象が使用中 | 承認があっても確保できるまで変更しない。承認が必要な変更に依存しない作業は継続できる。 |
| 目的や許可範囲が変わる | 担当者の承認だけで広げない。チケット全体を止め、依頼者の再承認と、担当者側での計画の見直しへ進む。 |

**参照** [UI-10](../ui/README.md#ui-10-コメントと追加範囲の承認)・[UI-11](../ui/README.md#ui-11-承認の受信箱と判断)・[UI-12](../ui/README.md#ui-12-自動修正の上限と再指示)・[UI-26](../ui/README.md#ui-26-契約の再承認と計画の見直し) ｜ [修正履歴](../database/README.md#実行履歴と判断の対応) ｜ [入出力](../api/README.md#操作設計-修正の履歴と再指示) ｜ [受領したTask内で開発を継続する](../../requirements/17-second-release.md#受領したtask内で開発を継続する) ｜ [工程の専門性](../../requirements/17-second-release.md#既存のai工程に専門性を付与する) ｜ [AC-26](../../requirements/12-acceptance-scenarios.md#ac-26-自動修正と担当者の再指示) ｜ [AC-27](../../requirements/12-acceptance-scenarios.md#ac-27-専門性と実行権限) ｜ [AC-28](../../requirements/12-acceptance-scenarios.md#ac-28-範囲追加と契約変更)

## 自動修正の上限と本人の再指示

初回の実装が検証で不合格となり、その後の修正も3回続けて不合格になった例です。最初の実装は修正回数に含めません。

![担当者のWeb、Control Plane、担当者のRunnerの間の処理。自動修正3回目も不合格。同じチケットを待機にする。未達項目と各回の結果を提示。原因について質問・訂正。次の案を提示、待機を維持。本人が修正の実行を指示。承認・競合・再開条件を確認。指示後の1回目を実行。修正内容と再検証の結果。](../diagrams/seq-r2-retry.svg)

| 条件 | 分岐と確定する結果 |
| --- | --- |
| 再び不合格 | 指示直後を含めて最大3回まで。連続して不合格なら再び本人の判断を待つ。途中で指摘内容や計画が変わっても起算点は変えない。 |
| 合格または追加の判断が必要 | 合格時は残りの回数を使わず次の工程へ進む。新しい変更範囲や契約の承認が必要なら、それを飛ばして再開しない。 |

**参照** [UI-10](../ui/README.md#ui-10-コメントと追加範囲の承認)・[UI-11](../ui/README.md#ui-11-承認の受信箱と判断)・[UI-12](../ui/README.md#ui-12-自動修正の上限と再指示)・[UI-26](../ui/README.md#ui-26-契約の再承認と計画の見直し) ｜ [修正履歴](../database/README.md#実行履歴と判断の対応) ｜ [入出力](../api/README.md#操作設計-修正の履歴と再指示) ｜ [受領したTask内で開発を継続する](../../requirements/17-second-release.md#受領したtask内で開発を継続する) ｜ [工程の専門性](../../requirements/17-second-release.md#既存のai工程に専門性を付与する) ｜ [AC-26](../../requirements/12-acceptance-scenarios.md#ac-26-自動修正と担当者の再指示) ｜ [AC-27](../../requirements/12-acceptance-scenarios.md#ac-27-専門性と実行権限) ｜ [AC-28](../../requirements/12-acceptance-scenarios.md#ac-28-範囲追加と契約変更)

## 工程ごとの確認手順と実行結果

[工程ごとの専門性（§7.11）](../../requirements/04-workflow.md#711-工程ごとの専門性)では、Runnerが各工程で最も比重の大きい分野（主分野）を優先し、確認手順を自動で選びます。図は、通常のEvaluatorが1回の評価で既存データとの互換性も確認する例です。

![Control Plane、Local Runner、Runner内の工程の間の処理。対象の作業と承認済みの範囲。工程と作業内容を照合。データベースの確認手順を選択。評価と互換性の確認を依頼。読み取り専用で評価。評価結果と根拠。実際のモデル・専門性と結果を対応付け。対象チケットに結果を返す。](../diagrams/seq-r2-expertise.svg)

**両CLIに共通の適用条件**

[第2リリースの提供目標](../../requirements/11-release-plan.md#194-提供目標と検証の範囲)は、Codex CLIとClaude Codeのどちらでも、調査・実装・評価に次の6分野を適用できることです。Runnerは工程ごとに作業の目的と承認範囲を照合します。利用者による専門性の設定や選択は不要で、適用した分野も表示しません。

| 手順 | 適用する条件 | その分野を選ばない例 | 選択理由コード |
| --- | --- | --- | --- |
| Database | データの保存形式、整合性、移行の安全性を扱う | 保存ボタンの文言だけを直す | `data_integrity` |
| Security | 認可や秘密情報の保護を扱う | 権限名の表記だけを直す | `access_or_secret` |
| Architecture | 責務の分割やモジュール間の依存方向を扱う | 単一関数内の変数名だけを直す | `component_boundary` |
| Impact | 変更が他の機能や呼び出し元に及ぼす影響を追う | 局所的な表示のずれだけを直す | `change_impact` |
| API | 要求・応答の仕様や互換性を扱う | 通信仕様を変えずに内部の変数名だけを直す | `api_contract` |
| Testing | 試験条件の設計や回帰試験の有効性を扱う | 既存の試験を所定の手順で実行するだけ | `test_coverage` |
| `general` | 6分野のどれにも該当しない | APIの互換性だけを確認する場合はAPIを選ぶ | `no_match` |

**工程ごとの選択例**

表は6分野を単独で適用する例と、通常手順を使う例です。どの手順でも[閲覧・書き込みの権限](../../requirements/05-local-runner.md#87-local-runnerの実行境界)は増えません。調査と評価は読み取り専用です。実装で変更できるのはTask用Worktree内の承認済みの範囲に限ります。

| 手順 | 調査 | 実装 | 評価 |
| --- | --- | --- | --- |
| Database | 移行対象の列と保存形式を調べる | 既存データを保つ移行処理を書く | 移行後も既存データを読めるか確認する |
| Security | 認可判定を通らない経路を探す | ログに秘密情報が残らないようにする | 権限のない利用者からの要求を拒否できるか確認する |
| Architecture | 表示層に混在する業務処理を特定する | 業務処理を表示層から分離する | 業務層が表示層に依存していないか確認する |
| Impact | 共通関数を使う画面を洗い出す | 共通関数の変更に合わせて各画面の呼び出しを直す | 影響を受ける画面に修正漏れがないか確認する |
| API | 応答の必須項目を旧仕様と照合する | 既存の応答項目を保って任意項目を追加する | 応答が旧仕様の必須項目と型を満たすか確認する |
| Testing | 不具合の再現条件を既存の試験と照合する | 再発を検出する試験を追加する | 修正前に失敗し修正後に通ることを試験結果から確認する |
| `general` | 保存ボタンの文言を定義した箇所を探す | 保存ボタンの文言だけを直す | 保存ボタンの文言が指定どおりか確認する |

**複数の分野に該当する場合**

最大の比重で並ぶ分野にSecurityがあれば、Securityを主分野にします。それ以外の同率は上の適用条件表の順で決めます。Securityの比重が低い場合は、比重の大きい分野を優先します。両CLIで同じ順序を使います。主分野の作業と同じ実行で両立する手順だけを併用します。実行回数は増やさず、独立した2回目の専門レビューは行いません。

- 調査では、移行対象の列の特定と、その列の閲覧制限の確認を同じ比重で扱います（主分野はSecurity、併用はDatabase）。
- 実装では、責務の分割と、影響を受ける呼び出し元の修正を承認範囲内で同じ比重で扱います（主分野はArchitecture、併用はImpact）。
- 評価では、応答の互換性を確認し、互換性の破綻を回帰試験で検出できるかも確認します（主分野はAPI、併用はTesting）。

一方、APIの互換性を評価するときに、回帰試験の期待値を現在の応答で上書きすると、差異を検出できません。評価では書き込みも許されないため、Testingの期待値更新は併用せず、主分野のAPIだけを適用します。

**運営用の記録と検証範囲**

[選択理由の記録範囲（§22）](../../requirements/13-decisions.md#22-設計と公開の前に確認する事項)に従い、実行ごとにTaskの種類、工程、実際に使ったCLIとモデル、主分野と併用した全分野、各手順の選択理由コードを実行結果に対応付けて構造化します。該当なしの場合は `general` と `no_match` を記録します。理由は表の定型コードだけとし、自由記述や人間の担当者情報は含めません。Summaryの追加を含め、この記録のために顧客リポジトリへ書き込みません。

製品責任者とRunner担当は、同じ工程・作業内容・承認範囲に対して、両CLIで期待する手順、理由コード、権限が一致するかを確認します。[第2リリースの展開順](../../requirements/17-second-release.md#既存のai工程に専門性を付与する)に従い、既存のEvaluatorで効果を確認できた分野から調査（Explore Worker）と実装（Implementation Worker）に広げます。

- [第2リリースの検証（AC-27）](../../requirements/12-acceptance-scenarios.md#ac-27-専門性と実行権限)では、2種類のCLI × 3工程 × 7手順（6分野の単独適用と `general`）の42通りについて、実際のCLI・モデル・手順・理由コード、対象Taskに届いた結果、作業ツリーの差分を照合します。併用と干渉は別に確認します。
- [将来の適用範囲](../../requirements/14-post-first-release.md#専門性の適用範囲)は、Supervisorを含む4役割 × 15分野の最大60通りです。これは役割と専門分野の組み合わせで、`general` は別枠です。

**参照** [UI-10](../ui/README.md#ui-10-コメントと追加範囲の承認)・[UI-11](../ui/README.md#ui-11-承認の受信箱と判断)・[UI-12](../ui/README.md#ui-12-自動修正の上限と再指示)・[UI-26](../ui/README.md#ui-26-契約の再承認と計画の見直し) ｜ [修正履歴](../database/README.md#実行履歴と判断の対応) ｜ [入出力](../api/README.md#操作設計-修正の履歴と再指示) ｜ [受領したTask内で開発を継続する](../../requirements/17-second-release.md#受領したtask内で開発を継続する) ｜ [工程の専門性](../../requirements/17-second-release.md#既存のai工程に専門性を付与する) ｜ [AC-26](../../requirements/12-acceptance-scenarios.md#ac-26-自動修正と担当者の再指示) ｜ [AC-27](../../requirements/12-acceptance-scenarios.md#ac-27-専門性と実行権限) ｜ [AC-28](../../requirements/12-acceptance-scenarios.md#ac-28-範囲追加と契約変更) ｜ [専門性の付与](../../requirements/17-second-release.md#既存のai工程に専門性を付与する)

## 担当者がチケットを開くまでの未読

同じ担当者が複数の画面でチケットを見ている例です。開いた時点までを既読にします。後から届いた通知は、その既読操作の対象に含めません。

![本人のWeb A、Control Plane、本人のWeb Bの間の処理。担当者に通知Aが発生。通知Aと未読の印。チケット詳細を開く。通知Bが追加。通知Aまでの既読が到着。本人・担当・対象範囲を照合。ボードを開く。通知Bは未読のまま。](../diagrams/seq-r2-read.svg)

| 条件 | 分岐と確定する結果 |
| --- | --- |
| 閉じていた端末 | 次に開いたときは未読の印だけを表示する。新着の一時表示が消えても、対象チケットを開くまでは未読のまま。 |
| 他の人が開く | 本人の既読位置は変わらない。担当または参加を失った場合は本人向け表示を止める。既読でも承認や計画変更の判断は残る。 |

**参照** [UI-26](../ui/README.md#ui-26-契約の再承認と計画の見直し)・[UI-27](../ui/README.md#ui-27-未読の表示とチケットを開く操作) ｜ [既読と判断](../database/README.md#実行履歴と判断の対応) ｜ [入出力](../api/README.md#操作設計-通知の既読と再承認) ｜ [担当者への通知と既読](../../requirements/09-interface-and-artifacts.md#144-担当者への通知と既読) ｜ [AC-28](../../requirements/12-acceptance-scenarios.md#ac-28-範囲追加と契約変更) ｜ [AC-29](../../requirements/12-acceptance-scenarios.md#ac-29-担当者への通知と既読)

## 中止処理でリモートに変更が残る場合

中止時点の内容が検証時と異なる例です。中止の確定に必要な情報がそろうまで変更予約を残します。図は未統合の変更を取り消す場合です。

![担当者のWeb、Control Plane、担当者のRunnerの間の処理。中止を要求。実行を止めて実際の状態を確認。検証後の変更と未統合のPR。対象と二つの選択肢を表示。キャンセルする。未統合の変更を整理。PRと専用枝を整理。リモートの確認結果。中止条件を照合し予約を解除。](../diagrams/seq-r2-cancel.svg)

| 条件 | 分岐と確定する結果 |
| --- | --- |
| 「変更を残す」 | 中止を取り消す。未統合なら通常の作業へ戻す。統合済みなら取り込まれた内容を再検証する。 |
| 統合済みで取り消す | 打ち消し用の依頼で進め、打ち消しの統合を確認して中止を確定する。端末内の整理に失敗した場合は別途再試行か手順の表示へ進む。 |

**参照** [UI-13](../ui/README.md#ui-13-成果物と検証結果の確認)・[UI-14](../ui/README.md#ui-14-中止処理と変更の扱い) ｜ [検証と統合](../database/README.md#検証結果とマップの整合性) ｜ [入出力](../api/README.md#操作設計-検証統合と中止の確定) ｜ [実装Taskの完了と構成マップの更新](../../requirements/17-second-release.md#実装taskの完了と構成マップの更新) ｜ [AC-02](../../requirements/12-acceptance-scenarios.md#ac-02-requestからdoneまで) ｜ [AC-13](../../requirements/12-acceptance-scenarios.md#ac-13-finalizer) ｜ [AC-14](../../requirements/12-acceptance-scenarios.md#ac-14-remote基準branchとdone) ｜ [AC-18](../../requirements/12-acceptance-scenarios.md#ac-18-cancel-review) ｜ [AC-37](../../requirements/12-acceptance-scenarios.md#ac-37-git操作の再送と監査)

## ドラフトPR作成の結果を受け取れない場合

Push済みの変更に対してドラフトPRを作成し、成功を示す応答が届かなかった例です。実際のブランチとコミットから、同じ変更に対応するPRを探します。

![Control Plane、担当者のRunner、GitHubの間の処理。最終処理の続きを指示。本人の認証とPush済みの内容を確認。ドラフトPR作成を要求。作成が完了。結果が不明なため再作成を保留。対象ブランチとPRを照会。既存のPRとコミット。確認した結果だけを報告。統合前はレビュー中。](../diagrams/seq-r2-git.svg)

| 条件 | 分岐と確定する結果 |
| --- | --- |
| 別の人の認証 | PR作成を止める。本人が認証を直して再開したら、Push済みの変更を照合してPR作成から進める。自動マージは行わない。 |
| 記録だけが未保存 | 実際の処理結果を維持する。監査イベントIDを作らず、既に満たした完了条件も取り消さない。統合の確認は別の結果として扱う。 |

**参照** [UI-13](../ui/README.md#ui-13-成果物と検証結果の確認)・[UI-14](../ui/README.md#ui-14-中止処理と変更の扱い) ｜ [検証と統合](../database/README.md#検証結果とマップの整合性) ｜ [入出力](../api/README.md#操作設計-検証統合と中止の確定) ｜ [実装Taskの完了と構成マップの更新](../../requirements/17-second-release.md#実装taskの完了と構成マップの更新) ｜ [AC-02](../../requirements/12-acceptance-scenarios.md#ac-02-requestからdoneまで) ｜ [AC-13](../../requirements/12-acceptance-scenarios.md#ac-13-finalizer) ｜ [AC-14](../../requirements/12-acceptance-scenarios.md#ac-14-remote基準branchとdone) ｜ [AC-18](../../requirements/12-acceptance-scenarios.md#ac-18-cancel-review) ｜ [AC-37](../../requirements/12-acceptance-scenarios.md#ac-37-git操作の再送と監査) ｜ [Git操作の結果](../../requirements/17-second-release.md#git操作の監査とdb保存失敗の通知)

## 初回解析の開始とやり直し

連携後の自動開始と管理者の操作が重なった場合です。同じリポジトリの初回解析を二重に始めないよう現在の状態を照合します。

![管理者のWeb、Control Plane、解析用Runnerの間の処理。対象の初回解析を確認。確定版・下書き・解析中を照合。再試行できる対象を表示。初回解析を依頼。自動開始と重なる依頼を一本化。基準ブランチを読み取り。進捗と最終確認時刻。下書きを返す。対象の下書きを表示。](../diagrams/seq-r2-initial.svg)

| 条件 | 分岐と確定する結果 |
| --- | --- |
| 60秒以上進捗が届かない | 最後の段階と時刻を残す。時間の経過だけで失敗と決めず、実行中に二つ目を作らない。 |
| 下書きがある | 再試行を案内せず下書きの確認に進む。管理者が対象を確認し、確定したときに現行版にする。確定版がある場合は再解析として扱う。 |

**参照** [UI-19](../ui/README.md#ui-19-初回解析と一括再解析)・[UI-20](../ui/README.md#ui-20-構成マップとコードグラフ) ｜ [マップの版](../database/README.md#検証結果とマップの整合性) ｜ [入出力](../api/README.md#操作設計-構成マップの解析と更新) ｜ [構成マップの一括再解析](../../requirements/17-second-release.md#構成マップの一括再解析) ｜ [多言語の解析](../../requirements/17-second-release.md#多言語の静的解析) ｜ [AC-09](../../requirements/12-acceptance-scenarios.md#ac-09-baseline-map) ｜ [AC-12](../../requirements/12-acceptance-scenarios.md#ac-12-構成マップの増分更新) ｜ [AC-34](../../requirements/12-acceptance-scenarios.md#ac-34-構成マップの再解析と閲覧) ｜ [AC-38](../../requirements/12-acceptance-scenarios.md#ac-38-解析の集中とproject間の公平性)

## 二つのリポジトリを一括再解析する

確定版のあるWebとAPIを選び、1台のRunnerで順に解析します。先に届いた下書きの確認と、次の解析は独立して進みます。

![管理者のWeb、Control Plane、解析用Runnerの間の処理。WebとAPIを選択。対象ごとに確定版と権限を照合。Webを解析。Webの下書き。続けてAPIを解析。Webの下書きを表示。APIの下書き。閲覧位置を保ち右上に案内。Webだけを確定。Webの現行版だけを更新。](../diagrams/seq-r2-batch.svg)

| 条件 | 分岐と確定する結果 |
| --- | --- |
| 予約の確定直後に通信が切れる | Webは送信前に保持した `batchId` で[元の予約を照会](../api/README.md#操作設計-構成マップの解析と更新)する。同じ対象を選んだ別の予約を開かず、成否が分からない間は再送しない。 |
| 後の解析が失敗 | 先に届いた下書きは確認・確定できる。失敗した対象に別のリポジトリの結果を反映しない。 |
| 下書きの確認を後回しにする | 右上の案内が消えても対象を選べば再び開ける。管理者が確定するまでAPIの現行版を維持する。 |

**参照** [UI-19](../ui/README.md#ui-19-初回解析と一括再解析)・[UI-20](../ui/README.md#ui-20-構成マップとコードグラフ) ｜ [マップの版](../database/README.md#検証結果とマップの整合性) ｜ [入出力](../api/README.md#操作設計-構成マップの解析と更新) ｜ [構成マップの一括再解析](../../requirements/17-second-release.md#構成マップの一括再解析) ｜ [多言語の解析](../../requirements/17-second-release.md#多言語の静的解析) ｜ [AC-09](../../requirements/12-acceptance-scenarios.md#ac-09-baseline-map) ｜ [AC-12](../../requirements/12-acceptance-scenarios.md#ac-12-構成マップの増分更新) ｜ [AC-34](../../requirements/12-acceptance-scenarios.md#ac-34-構成マップの再解析と閲覧) ｜ [AC-38](../../requirements/12-acceptance-scenarios.md#ac-38-解析の集中とproject間の公平性)

## 統合後のマップの増分更新

基準ブランチへの統合と検証した変更が一致した場合です。チケットの完了判定に必要な条件を満たせば、マップの更新を待たずに次へ進みます。

![後続の作業、Control Plane、担当者のRunnerの間の処理。統合の根拠と検証結果。完了条件を照合して完了を記録。依存の解除と競合の再判定。最新版を照会。基準となるマップの版。差分と周辺を解析。反映前に再照合。最新の版と変更履歴。再評価した更新案。対応を確認できた変更を反映。](../diagrams/seq-r2-increment.svg)

| 条件 | 分岐と確定する結果 |
| --- | --- |
| 途中で手動確定 | 古い版に対する更新案はそのまま使わない。改名前後の対応を確認できる場合は同じIDを維持する。対応が不明なら現行版を保つ。 |
| 更新を待たずに次へ進む | 完了済みの変更予約で後続を止めない。現在のマップと実際の変更範囲で判定。検証記録、統合の根拠と監査記録は保つ。 |

**参照** [UI-19](../ui/README.md#ui-19-初回解析と一括再解析)・[UI-20](../ui/README.md#ui-20-構成マップとコードグラフ) ｜ [マップの版](../database/README.md#検証結果とマップの整合性) ｜ [入出力](../api/README.md#操作設計-構成マップの解析と更新) ｜ [構成マップの一括再解析](../../requirements/17-second-release.md#構成マップの一括再解析) ｜ [多言語の解析](../../requirements/17-second-release.md#多言語の静的解析) ｜ [AC-09](../../requirements/12-acceptance-scenarios.md#ac-09-baseline-map) ｜ [AC-12](../../requirements/12-acceptance-scenarios.md#ac-12-構成マップの増分更新) ｜ [AC-34](../../requirements/12-acceptance-scenarios.md#ac-34-構成マップの再解析と閲覧) ｜ [AC-38](../../requirements/12-acceptance-scenarios.md#ac-38-解析の集中とproject間の公平性)

## 過去のマップからファイルを開く

閲覧する版とリポジトリを選び、当時のコミットにあるファイルを開く例です。解析用Runnerが停止中でも、保存したマップからリンク先を特定できます。

![Control Plane、利用者のWeb、GitHubの間の処理。過去の確定版を選択。対象の構成と基準コミット。ファイル名を選択。当時の相対パスとコミットを照合。別タブでファイルを開く。現在の閲覧権限を確認。閲覧結果を別タブに表示。元のタブは選択した版を維持。](../diagrams/seq-r2-historic.svg)

| 条件 | 分岐と確定する結果 |
| --- | --- |
| 対象を特定できない | 最新のブランチや同名の別ファイルで置き換えない。別のリポジトリだけが更新された版は、変更がないことと直前の構成を示す。 |
| 閲覧に失敗 | 元のタブは引き続き利用できる。AWOPは本文やクリック履歴、閲覧結果を保存しない。リンクにログイン情報を付けず、どの階層でも .env と .env.* は対象外。 |

**参照** [UI-19](../ui/README.md#ui-19-初回解析と一括再解析)・[UI-20](../ui/README.md#ui-20-構成マップとコードグラフ) ｜ [マップの版](../database/README.md#検証結果とマップの整合性) ｜ [入出力](../api/README.md#操作設計-構成マップの解析と更新) ｜ [構成マップの一括再解析](../../requirements/17-second-release.md#構成マップの一括再解析) ｜ [多言語の解析](../../requirements/17-second-release.md#多言語の静的解析) ｜ [AC-09](../../requirements/12-acceptance-scenarios.md#ac-09-baseline-map) ｜ [AC-12](../../requirements/12-acceptance-scenarios.md#ac-12-構成マップの増分更新) ｜ [AC-34](../../requirements/12-acceptance-scenarios.md#ac-34-構成マップの再解析と閲覧) ｜ [AC-38](../../requirements/12-acceptance-scenarios.md#ac-38-解析の集中とproject間の公平性) ｜ [ファイルの閲覧](../../requirements/17-second-release.md#構成マップからファイルを読む)

## 過去のチケットをまとめて改善解析する

元の担当者がオフラインでも、管理者は自分のRunnerで共有済みの記録を読み取れます。対象期間はチケットの作成日ではなく手戻りの発生日で決まります。

![管理者のWeb、Control Plane、管理者のRunnerの間の処理。期間と本人の実行先を指定。管理権限・対象すべての許可を確認。対象の共有記録を渡す。読み取り専用で解析。原因・修正案・出典を報告。同じ提案と重複する出典を照合。提案と元チケットを表示。提案の採用を確定。採用した本人の依頼を開く。](../diagrams/seq-r2-study.svg)

| 条件 | 分岐と確定する結果 |
| --- | --- |
| 途中で許可を失う | 解析全体を止め、理由と停止箇所を示す。保存済みの提案は残す。再実行で同じ出典や提案を追加しない。 |
| 複数の管理者が同時に採用 | 先に確定した人の通常の依頼を1件だけ作る。もう一人には「採用済み」だけを表示。契約承認後に作られた改善チケットは提案から開ける。 |

**参照** [UI-21](../ui/README.md#ui-21-過去の作業の改善解析)・[UI-22](../ui/README.md#ui-22-改善提案の採用と見送り) ｜ [提案と出典](../database/README.md#論理er図-顧客プロジェクトの改善提案) ｜ [入出力](../api/README.md#操作設計-手戻りの解析と改善提案) ｜ [手動の改善解析](../../requirements/15-improvement-proposals.md#232-手動の改善解析) ｜ [AC-32](../../requirements/12-acceptance-scenarios.md#ac-32-改善解析と提案の採用)

## 報告の取消しと受付が重なった場合

報告元で確定した情報を収集し、AWOP開発プロジェクトの管理者がお問い合わせを確認する例です。図は収集が先に確定した場合です。

![報告元の管理者、Control Plane、AWOPの管理者の間の処理。報告内容を確認して確定。元の本文を固定して収集待ち。対象の状態を照合し受付を確定。取消しを要求。受付済みのため取消し不可。お問い合わせを開く。現在の管理権限を照合し閲覧を記録。受付した4項目だけを表示。関連する改善提案を確認。](../diagrams/seq-r2-collect.svg)

| 条件 | 分岐と確定する結果 |
| --- | --- |
| 取消しが先 | 現管理者が収集前に取り消したら本文の固定を解除。受付も通知も行わない。訂正後に改めて報告すると、その内容だけが1件届く。 |
| 収集時の所属 | 報告者が参加中ならMemberに変わっていても本人へ受付を通知。脱退後は通知しない。プロジェクトが削除保留なら収集しない。 |

**参照** [UI-23](../ui/README.md#ui-23-awopへの報告と取消し)・[UI-24](../ui/README.md#ui-24-お問い合わせと本体の改善) ｜ [受付と紐付け](../database/README.md#論理er図-報告とお問い合わせ) ｜ [入出力](../api/README.md#操作設計-報告の確定とお問い合わせ) ｜ [取消しと受付](../../requirements/16-awop-feedback.md#242-取消しと受付) ｜ [AC-33](../../requirements/12-acceptance-scenarios.md#ac-33-報告の取消しと受付)

## お問い合わせを本体の改善に結び付ける

複数の顧客から同じ症状が届いた場合です。お問い合わせの記録は分けたまま、原因と必要な修正が同じものを一つの提案に結び付けます。

![開発側の管理者、Control Plane、管理者のRunnerの間の処理。受付済みの内容を確認。提案と既存の紐付けを照合。関係する提案と出典を表示。間違った紐付けを訂正。管理者が移した先を保持。手順名・症状・改善案を渡す。確認方法の案。管理者が内容を確認。確認方法を補って採用。](../diagrams/seq-r2-group.svg)

| 条件 | 分岐と確定する結果 |
| --- | --- |
| 再処理 | 同じお問い合わせの再処理で提案を増やさず、人が移した先を保持。既存の確認方法を上書きしない。 |
| 採用後 | AWOP開発側はローカルで修正し、製品上の依頼やチケットを作らない。顧客には受付後の開発状況や他社の報告を表示しない。 |

**参照** [UI-23](../ui/README.md#ui-23-awopへの報告と取消し)・[UI-24](../ui/README.md#ui-24-お問い合わせと本体の改善) ｜ [受付と紐付け](../database/README.md#論理er図-報告とお問い合わせ) ｜ [入出力](../api/README.md#操作設計-報告の確定とお問い合わせ) ｜ [取消しと受付](../../requirements/16-awop-feedback.md#242-取消しと受付) ｜ [AC-33](../../requirements/12-acceptance-scenarios.md#ac-33-報告の取消しと受付)

## 削除保留と管理者の再試行

削除条件を満たしても台帳への記録を確認できず、プロジェクトが残った場合です。別端末から直接開いた参加者にも、閲覧権限を確認して状態と理由を返します。

![管理者のWeb、Control Plane、削除台帳の間の処理。正式名と対象を指定し確定。現在の権限と削除条件を確認。削除記録の照合。台帳への記録が未確認。対象が残るため削除保留。各画面の上部に状態と理由を表示。現在の管理者が再試行。通常の条件と処理状況を再確認。最新の削除記録を照合。台帳とDBの両方で完了を確認。](../diagrams/seq-r2-pending.svg)

| 条件 | 分岐と確定する結果 |
| --- | --- |
| 開始条件を満たさない | 実行中の作業などがあれば、状態を変えず削除を拒否。 |
| 削除保留中 | メニューは名前だけ。開いた各画面の上部に状態と理由を表示。権限内の閲覧を維持し、Runnerの操作や自動収集も制限。 |
| DBから既に消えている | 運営が削除記録とDBを照合し、両方の確認後に完了を知らせる。顧客の管理者に新しい権限は付与しない。 |

**参照** [UI-25](../ui/README.md#ui-25-プロジェクト削除の確認と保留) ｜ [削除と復元](../database/README.md#プロジェクトの削除と復元) ｜ [入出力](../api/README.md#操作設計-削除保留と復元対象) ｜ [Projectの削除保留](../../requirements/02-project-access.md#48-projectの削除保留) ｜ [AC-35](../../requirements/12-acceptance-scenarios.md#ac-35-削除保留とバックアップ) ｜ [AC-17](../../requirements/12-acceptance-scenarios.md#ac-17-backup復元後の旧実行拒否)

## 削除前の保存世代から復元する

元環境の書き込みを止めてから、復元時にS3の現行削除台帳を再照合します。元DBを失った場合は、対象世代の取得後に書き出した暗号化済みProject一覧と別に保管したSHA-256が必要です。

![元環境の書き込み停止後に保存世代を選び、復元時にS3の現行削除台帳を再照合。保存後に削除されたプロジェクトもデータと添付を除外し、旧セッションと実行の扱いを確認する。](../diagrams/seq-r2-restore.svg)

| 条件 | 分岐と確定する結果 |
| --- | --- |
| 台帳の取得に失敗・削除が未確定 | 停止を維持する。DB内の削除記録だけで復元を続けない。 |
| 報告元を削除済み | 収集待ちの報告は除外。受付済みの報告元名は「削除済みのProject」に置き換え、手順名・症状・改善案を残す。 |
| 本番の定期保存に失敗 | 直前の成功世代を残し、運営にメールで知らせる。失敗通知を開くたびにAWOP本体の開発プロジェクトへの所属を確認し、現参加者全員にだけ表示する。 |

**参照** [UI-25](../ui/README.md#ui-25-プロジェクト削除の確認と保留) ｜ [削除と復元](../database/README.md#プロジェクトの削除と復元) ｜ [入出力](../api/README.md#操作設計-削除保留と復元対象) ｜ [Projectの削除保留](../../requirements/02-project-access.md#48-projectの削除保留) ｜ [AC-35](../../requirements/12-acceptance-scenarios.md#ac-35-削除保留とバックアップ) ｜ [AC-17](../../requirements/12-acceptance-scenarios.md#ac-17-backup復元後の旧実行拒否)

---

[API設計書](../api/README.md) ｜ [詳細設計の目次](../README.md) ｜ [インフラ設計書](../infrastructure/README.md)
