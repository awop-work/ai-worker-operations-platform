# AWOP 詳細設計書

**第2リリース** ｜ [基本設計書](../basic-design/README.md) ｜ [要件の目次](../requirements/README.md) ｜ [ドキュメント一覧](../README.md#ドキュメント一覧)

詳細設計書は分野別の5冊と、別冊のテーブル定義書で構成しています。各冊のMarkdownはGitHubで読めます。HTMLは1ファイルで開き、本文の検索と図の拡大ができます。PDFは各冊でページ番号を付け、目次から本文や付録へ移動できます。

[分冊案内をHTMLで開く](./awop-detailed-design-release-2.html) ｜ [分冊案内をPDFで開く](./awop-detailed-design-release-2.pdf)

## 目次

| 設計書 | 内容 | 形式 |
| --- | --- | --- |
| [画面設計書](./ui/README.md) | 27の画面・メニュー・確認操作 | [HTML](./ui/awop-ui-design-release-2.html) ・ [PDF](./ui/awop-ui-design-release-2.pdf) |
| [第2リリースのWeb画面設計書](./ui/web-redesign.md) | 作業を選び、上部のボタンで操作前後や役割ごとの画面を切り替える | [作業別の目次](./ui/awop-web-redesign.html) ・ [PDF版](./ui/awop-web-redesign.pdf) |
| [データベース設計書](./database/README.md) | 全体図、物理ER図35枚、論理ER図2枚、整合性と保持条件 | [HTML](./database/awop-database-design-release-2.html) ・ [PDF](./database/awop-database-design-release-2.pdf) |
| [別冊 テーブル定義書](./database/tables.md) | 84表の列、主キー・外部キー、索引と制約 | [HTML](./database/awop-table-definitions-release-2.html) ・ [PDF](./database/awop-table-definitions-release-2.pdf) |
| [API設計書](./api/README.md) | 14分野の入出力とProtocolの97操作 | [HTML](./api/awop-api-design-release-2.html) ・ [PDF](./api/awop-api-design-release-2.pdf) |
| [シーケンス図](./sequence/README.md) | 30の処理と例外時の分岐 | [HTML](./sequence/awop-sequence-design-release-2.html) ・ [PDF](./sequence/awop-sequence-design-release-2.pdf) |
| [インフラ設計書](./infrastructure/README.md) | 配置、環境の分離、配布と復旧 | [HTML](./infrastructure/awop-infrastructure-design-release-2.html) ・ [PDF](./infrastructure/awop-infrastructure-design-release-2.pdf) |

## 操作から設計を引く

左から順に、画面で選べる操作、保存するときの条件、入出力、処理の流れを確認できます。画面IDは画面設計書の参照番号です。

| 対象 | 画面 | DB | API | シーケンス |
| --- | --- | --- | --- | --- |
| ログインと参加 | [UI-01](./ui/README.md#ui-01-ログインと招待の受諾)・[UI-02](./ui/README.md#ui-02-本人メニューと参加先の切り替え)・[UI-17](./ui/README.md#ui-17-プロジェクトの参加者と役割) | [招待と確認コード](./database/README.md#物理er図-招待と確認コード) | [入出力](./api/README.md#操作設計-ログインと参加) | [招待の確認と参加](./sequence/README.md#招待の確認と参加) |
| 参加者とリポジトリの管理 | [UI-17](./ui/README.md#ui-17-プロジェクトの参加者と役割)・[UI-18](./ui/README.md#ui-18-リポジトリの連携と自動操作) | [プロジェクトと所属](./database/README.md#データベース設計方針) | [入出力](./api/README.md#操作設計-参加者とリポジトリの管理) | [非公開リポジトリの連携](./sequence/README.md#非公開リポジトリの連携) |
| Runnerの登録と入れ替え | [UI-15](./ui/README.md#ui-15-本人のrunnerと登録)・[UI-16](./ui/README.md#ui-16-開発コンテナの登録と置き換え) | [Runnerの登録](./database/README.md#物理er図-runnerの登録と所有者) | [入出力](./api/README.md#操作設計-runnerの登録と入れ替え) | [通信断からの再開](./sequence/README.md#通信断からの再開) ・ [Runnerの登録から受領可能まで](./sequence/README.md#runnerの登録から受領可能まで) ・ [コンテナを作り直したときの登録](./sequence/README.md#コンテナを作り直したときの登録) |
| 依頼候補の保存と承認 | [UI-03](./ui/README.md#ui-03-概要と本人の担当)・[UI-04](./ui/README.md#ui-04-自分の依頼と下書き)・[UI-05](./ui/README.md#ui-05-markdownの取り込みと契約の確認) | [保存期限](./database/README.md#データの保持と削除) | [入出力](./api/README.md#操作設計-依頼候補の保存と承認) | [相談から計画の確定まで](./sequence/README.md#相談から計画の確定まで) ・ [Markdownから依頼を選ぶ](./sequence/README.md#markdownから依頼を選ぶ) |
| 調査と実装の依存関係 | [UI-06](./ui/README.md#ui-06-初期計画と調査の反映)・[UI-09](./ui/README.md#ui-09-チケット詳細と関係図) | [版と依存関係](./database/README.md#依頼からチケットまでの版管理) | [入出力](./api/README.md#操作設計-調査と実装の依存関係) | [中止した調査のやり直し](./sequence/README.md#中止した調査のやり直し) |
| 受領候補と実行先 | [UI-07](./ui/README.md#ui-07-チケットボードと優先度)・[UI-08](./ui/README.md#ui-08-実行先の選択と受領) | [受領と予約](./database/README.md#受領を確定するトランザクション) | [入出力](./api/README.md#操作設計-受領候補と実行先) | [受領と実行指示](./sequence/README.md#受領と実行指示) ・ [候補の照会と実行先の選択](./sequence/README.md#候補の照会と実行先の選択) |
| 競合と待機の解除 | [UI-07](./ui/README.md#ui-07-チケットボードと優先度)・[UI-09](./ui/README.md#ui-09-チケット詳細と関係図)・[UI-11](./ui/README.md#ui-11-承認の受信箱と判断) | [競合の記録](./database/README.md#物理er図-待ち順と競合の判定) | [入出力](./api/README.md#操作設計-競合と待機の解除) | [仕様の競合と順番待ちの解除](./sequence/README.md#仕様の競合と順番待ちの解除) ・ [判断の差し戻しと再提出](./sequence/README.md#判断の差し戻しと再提出) |
| 修正の履歴と再指示 | [UI-10](./ui/README.md#ui-10-コメントと追加範囲の承認)・[UI-11](./ui/README.md#ui-11-承認の受信箱と判断)・[UI-12](./ui/README.md#ui-12-自動修正の上限と再指示)・[UI-26](./ui/README.md#ui-26-契約の再承認と計画の見直し) | [修正履歴](./database/README.md#実行履歴と判断の対応) | [入出力](./api/README.md#操作設計-修正の履歴と再指示) | [コメントから追加範囲を承認する](./sequence/README.md#コメントから追加範囲を承認する) ・ [自動修正の上限と本人の再指示](./sequence/README.md#自動修正の上限と本人の再指示) ・ [工程ごとの確認手順と実行結果](./sequence/README.md#工程ごとの確認手順と実行結果) |
| 通知の既読と再承認 | [UI-26](./ui/README.md#ui-26-契約の再承認と計画の見直し)・[UI-27](./ui/README.md#ui-27-未読の表示とチケットを開く操作) | [既読と判断](./database/README.md#実行履歴と判断の対応) | [入出力](./api/README.md#操作設計-通知の既読と再承認) | [追加修正と契約の再承認](./sequence/README.md#追加修正と契約の再承認) ・ [担当者がチケットを開くまでの未読](./sequence/README.md#担当者がチケットを開くまでの未読) |
| 検証、統合と中止の確定 | [UI-13](./ui/README.md#ui-13-成果物と検証結果の確認)・[UI-14](./ui/README.md#ui-14-中止処理と変更の扱い) | [検証と統合](./database/README.md#検証結果とマップの整合性) | [入出力](./api/README.md#操作設計-検証統合と中止の確定) | [検証した変更の統合](./sequence/README.md#検証した変更の統合) ・ [中止処理でリモートに変更が残る場合](./sequence/README.md#中止処理でリモートに変更が残る場合) ・ [ドラフトPR作成の結果を受け取れない場合](./sequence/README.md#ドラフトpr作成の結果を受け取れない場合) |
| 構成マップの解析と更新 | [UI-19](./ui/README.md#ui-19-初回解析と一括再解析)・[UI-20](./ui/README.md#ui-20-構成マップとコードグラフ) | [マップの版](./database/README.md#検証結果とマップの整合性) | [入出力](./api/README.md#操作設計-構成マップの解析と更新) | [初回解析の開始とやり直し](./sequence/README.md#初回解析の開始とやり直し) ・ [二つのリポジトリを一括再解析する](./sequence/README.md#二つのリポジトリを一括再解析する) ・ [統合後のマップの増分更新](./sequence/README.md#統合後のマップの増分更新) ・ [過去のマップからファイルを開く](./sequence/README.md#過去のマップからファイルを開く) |
| 手戻りの解析と改善提案 | [UI-21](./ui/README.md#ui-21-過去の作業の改善解析)・[UI-22](./ui/README.md#ui-22-改善提案の採用と見送り) | [提案と出典](./database/README.md#論理er図-顧客プロジェクトの改善提案) | [入出力](./api/README.md#操作設計-手戻りの解析と改善提案) | [改善提案の採用と報告](./sequence/README.md#改善提案の採用と報告) ・ [過去のチケットをまとめて改善解析する](./sequence/README.md#過去のチケットをまとめて改善解析する) |
| 報告の確定とお問い合わせ | [UI-23](./ui/README.md#ui-23-awopへの報告と取消し)・[UI-24](./ui/README.md#ui-24-お問い合わせと本体の改善) | [受付と紐付け](./database/README.md#論理er図-報告とお問い合わせ) | [入出力](./api/README.md#操作設計-報告の確定とお問い合わせ) | [報告の取消しと受付が重なった場合](./sequence/README.md#報告の取消しと受付が重なった場合) ・ [お問い合わせを本体の改善に結び付ける](./sequence/README.md#お問い合わせをawopの改善に結び付ける) |
| 削除保留と復元対象 | [UI-25](./ui/README.md#ui-25-プロジェクト削除の確認と保留) | [削除と復元](./database/README.md#プロジェクトの削除と復元) | [入出力](./api/README.md#操作設計-削除保留と復元対象) | [削除保留と管理者の再試行](./sequence/README.md#削除保留と管理者の再試行) ・ [削除前の保存世代から復元する](./sequence/README.md#削除前の保存世代から復元する) |

## データの関係を調べる

- [全体図](./database/README.md#データベース全体図)で依頼から実行までの流れをたどり、[機能別の物理ER図35枚](./database/README.md#機能別の物理er図)から関係する表を開けます。
- 第2リリースで追加する[顧客側の改善提案](./database/README.md#論理er図-顧客プロジェクトの改善提案)と[AWOPへの報告](./database/README.md#論理er図-報告とお問い合わせ)は、要件をもとにした論理ER図です。

## チケットの受領を追う

- [画面で誰がどのRunnerを選べるか](./ui/README.md#ボードからチケットを引き受ける)
- [どの入力を送れるか、受領できたかをどう読むか](./api/README.md#担当変更と受領)
- [担当と実行枠、変更範囲をどこで確保するか](./database/README.md#受領を確定するトランザクション)
- [二人が同時に受領したとき、どちらの実行を始めるか](./sequence/README.md#受領と実行指示)
- [実行中の通信断](./sequence/README.md#通信断からの再開)と[サーバーの復元](./infrastructure/README.md#障害時の判断と復元)で、それぞれ何を照合するか

### 操作に関係する定義

画面の動きと照合するための参照先です。表の保存先は主な関連データを示します。一つのAPIがすべての表を直接更新するとは限りません。

| 利用者の操作 | Protocolの操作ID | 関連するテーブル |
| --- | --- | --- |
| 相談を始める | [createProjectRequest](./api/operations.md#createprojectrequest) | [requests](./database/tables.md#requests)・[conversation_messages](./database/tables.md#conversation_messages) |
| 契約を承認する | [approveProjectRequestContract](./api/operations.md#approveprojectrequestcontract) | [contract_versions](./database/tables.md#contract_versions)・[approvals](./database/tables.md#approvals) |
| 実行計画を確認する | [readRequestTaskPlan](./api/operations.md#readrequesttaskplan) | [task_plans](./database/tables.md#task_plans)・[tasks](./database/tables.md#tasks)・[task_dependencies](./database/tables.md#task_dependencies) |
| Webで自分を担当にして受領する | [changeTaskAssignment](./api/operations.md#changetaskassignment) | [claims](./database/tables.md#claims)・[leases](./database/tables.md#leases)・[executions](./database/tables.md#executions)・[change_reservations](./database/tables.md#change_reservations) |
| 本人のRunnerで指示を取得する | [claimRunnerTaskCommand](./api/operations.md#claimrunnertaskcommand) | [command_outbox](./database/tables.md#command_outbox)・[runner_sessions](./database/tables.md#runner_sessions) |
| 判断を返す | [decideHumanGate](./api/operations.md#decidehumangate) | [human_gates](./database/tables.md#human_gates)・[human_gate_decisions](./database/tables.md#human_gate_decisions) |
| 統合した変更を確認する | [confirmTaskIntegration](./api/operations.md#confirmtaskintegration) | [verification_snapshots](./database/tables.md#verification_snapshots)・[task_impacts](./database/tables.md#task_impacts) |

## 定義書と参照した版

| 資料 | 対象と参照元 |
| --- | --- |
| [別冊 テーブル定義書](./database/tables.md) | 84テーブル、1,120列。Control Plane `82266bea7c` の移行SQLから列の用途と型、NULL可否、既定値、外部キー305本と索引349本を整理 |
| [API設計書の付録B 操作別API一覧](./api/operations.md) | 重複を除く97操作。Protocol `c0fc610e8a` のOpenAPIからメソッド、パス、認証、要求と応答を整理 |

Web `c2b946fe9c`、Control Plane `82266bea7c`、Local Runner `9e82198a9e` で参照先を照合しました。対象版にない通信項目は本文で区別しています。要件の判断には[第2リリースの要件](../requirements/17-second-release.md)と[受け入れシナリオ](../requirements/12-acceptance-scenarios.md)を参照してください。

## 関連資料

[システム構成とリポジトリの境界](./architecture/system-architecture.md) ｜ [DB制約の検証記録](./database/table-definition-evidence.md) ｜ [作業画面の設計案](./ui/awop-09-18-workspace-redesign.md) ｜ [設計判断の記録](../decisions/)
