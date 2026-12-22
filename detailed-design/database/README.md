# 02 データベース設計書

**第2リリース** ｜ [詳細設計の目次](../README.md) ｜ [HTML版](./awop-database-design-release-2.html) ｜ [PDF版](./awop-database-design-release-2.pdf) ｜ [別冊 テーブル定義書](./tables.md)

1. [データベース概要](#データベース概要)
2. [データベース設計方針](#データベース設計方針)
3. [ER図の読み方](#er図の読み方)
4. [データベース全体図](#データベース全体図)
5. [機能別ER図](#機能別の物理er図)
6. [データ整合性と排他制御](#データ整合性と排他制御)
7. [データの保持と削除](#データの保持と削除)

## データベース概要

AWOPは、プロジェクトへの参加、依頼と承認、作業の実行、検証結果をControl PlaneのPostgreSQLで管理します。チケットから、その実行が参照した契約版と、どのRunnerで得られた結果かをたどれます。

### 主要なデータのつながり

| 起点 | つながり | 何を特定できるか |
| --- | --- | --- |
| プロジェクト | 利用者、所属、リポジトリ | 誰がどのプロジェクトに参加し、どのリポジトリが対象になるか |
| 依頼 | 契約の起点、契約版、承認 | どの版に対して依頼者が承認したか |
| 計画 | 承認済みの契約版、チケット、依存関係 | 各チケットがどの計画に属し、どの作業に依存するか |
| 受領 | 担当者、Runner、実行枠、変更予約 | 同時点に誰がどの対象を変更できるか |
| 実行 | 指示、結果、検証記録、成果物 | 再開前後のどちらの実行で、何を検証したか |

### 設計の基準

物理ER図はControl Planeのコミット `82266bea7c` に含まれる81件の移行SQLに基づきます。図と別冊で同じ84表を扱います。第2リリースで必要な改善提案と報告の関係は論理ER図に示します。稼働環境への適用状況は対象外です。

**参照** [全体図](#データベース全体図) ｜ [機能別ER図](#機能別の物理er図) ｜ [別冊 テーブル定義書](./tables.md) ｜ [検証記録](./table-definition-evidence.md)

## データベース設計方針

プロジェクトに属するデータは、プロジェクトと対象レコードの組で特定します。複数プロジェクトで共通の利用者やRunnerの登録は、所属やリポジトリごとの利用許可と分けて管理します。

### データの所属と一意性

| 対象 | 保存単位と制約 |
| --- | --- |
| 利用者と所属 | 利用者は `users` に1件。所属は `memberships` のプロジェクトIDと利用者IDの組で一意にする。 |
| リポジトリ | 正規化した識別子が等しい有効なリポジトリは全体で最大1件。登録時の競合は一意索引で防ぐ。 |
| プロジェクト内の参照 | 親のIDと `project_id` を組にした外部キーで、異なるプロジェクトの親を参照できないようにする。操作権限はControl Planeが別途照合する。 |
| Runner | 第2リリースでは本人の有効な登録間で名前を一意にする。オフラインでも重複を防ぎ、失効後は再利用を許す。改名や置き換えで過去の実行が参照するIDを変更しない。 |

### 状態と履歴

更新可能な行は期待した版と現在の版が一致するときに更新し、同時に版を進めます。契約と構成マップは新しい版を追加し、以前の実行が参照した内容を残します。復元世代はデータベース全体で管理し、個々のレコードの改訂番号と区別します。

**参照** [設計判断 0002](../../decisions/0002-database-table-definitions.md) ｜ [所属と役割](#物理er図-利用者の所属と追加の役割) ｜ [Runnerの登録](#物理er図-runnerの登録と所有者) ｜ [AC-23](../../requirements/12-acceptance-scenarios.md#ac-23-project-repository所有と公平な負荷境界)

## ER図の読み方

物理ER図は、移行SQLで定義された表と列から主要な関係を抜き出しています。論理ER図では、業務上区別するデータとその件数を示します。論理ER図にある名称は、実装する表名や列名を指定するものではありません。

| 表記 | 読み方 |
| --- | --- |
| PK、FK、PK/FK | 主キー、外部キー、またはその両方に含まれる列。複数列で一つのキーを構成する場合は組で読む。 |
| 型の末尾の `?` | NULLを許す列。参照が任意かどうかは、外部キーを構成する列の組で確認する。 |
| 1、0..1、0..N | 反対側の1行に対応する行が、必ず1件、最大1件、または0件以上あることを示す。 |

### 例 依頼と契約の関係

一つの依頼に対する契約の起点は最大1件です。その起点に複数の契約版が属し、各版には複数の判断記録を残せます。承認済みの行に限ると、同じ版に最大1件です。

関係線は履歴全体の件数を表します。有効な行だけに適用される上限は、条件付き一意索引で確認します。図で省略した列、外部キーの参照先と列順、親を削除した場合の扱いは別冊に収録しています。

**参照** [依頼と契約の承認](#物理er図-依頼と契約の承認) ｜ [承認記録](./tables.md#approvals) ｜ [別冊 テーブル定義書](./tables.md)

## データベース全体図

プロジェクトを起点に、誰が参加し、どの依頼をどの契約版で計画し、どの端末で実行したかを追うための全体図です。主要な12表を示します。

![利用者とプロジェクトの所属、依頼から契約版と計画への参照、チケットの受領と実行、Runnerの接続をたどる全体図。](../diagrams/er-overview.svg)

線の端の数は、反対側の1行から見た件数です。たとえば1件の依頼に結び付く契約の起点は最大1件、その起点に属する契約版は0件以上です。

すべての分野は[機能別の一覧](#機能別の物理er図)から開けます。図にない参照列と参照先は[別冊 テーブル定義書](./tables.md)で確認できます。

**参照** [図の一覧](#機能別の物理er図) ｜ [主キーと外部キーの読み方](#er図の読み方) ｜ [改善提案](#論理er図-顧客プロジェクトの改善提案) ｜ [お問い合わせ](#論理er図-報告とお問い合わせ)

## 機能別の物理ER図

84表を主な用途で11分野に分けました。複数の分野に関わる図は両方から開けます。図の下の表名から、別冊の該当箇所を確認できます。

| 分野 | 物理ER図 |
| --- | --- |
| 認証とセッション（3表） | [認証とセッション](#物理er図-認証とログインの復元世代) |
| プロジェクトと権限（8表） | [所属と追加の役割](#物理er図-利用者の所属と追加の役割) ｜ [役割と権限](#物理er図-役割と操作権限) ｜ [招待と確認コード](#物理er図-招待と確認コード) ｜ [自動操作の設定](#物理er図-自動操作の設定と利用許可) |
| リポジトリとRunner（10表） | [登録と所有者](#物理er図-runnerの登録と所有者) ｜ [接続とCLI](#物理er図-runnerの接続と利用可能なcli) ｜ [リポジトリの許可](#物理er図-リポジトリごとの実行許可) ｜ [接続先](#物理er図-プロジェクトとrunnerの対応) ｜ [自動操作と許可](#物理er図-自動操作の設定と利用許可) |
| 依頼と契約（11表） | [依頼と承認](#物理er図-依頼と契約の承認) ｜ [相談の記録](#物理er図-依頼と相談の記録) ｜ [指示と結果](#物理er図-相談の指示と処理結果) ｜ [契約の対象](#物理er図-契約版の対象と仕様の確認) |
| 計画とチケット（11表） | [計画と依存関係](#物理er図-計画とチケットの依存関係) ｜ [グループ](#物理er図-計画とチケットグループ) ｜ [対象と追加提案](#物理er図-チケットの対象と追加提案) ｜ [履歴](#物理er図-工程と状態の履歴) |
| 待ち順と受領（6表） | [受領と実行](#物理er図-チケットの受領と実行) ｜ [実行枠と予約](#物理er図-実行枠と変更範囲の予約) ｜ [待ち順と競合](#物理er図-待ち順と競合の判定) |
| 実行と再開（8表） | [指示と再開地点](#物理er図-実行指示と再開地点) ｜ [操作結果](#物理er図-指示に対する操作結果) ｜ [利用許可](#物理er図-実行時に使った利用許可) ｜ [統合と監査](#物理er図-統合操作と利用先の監査) |
| 人の判断と取消し（8表） | [判断履歴](#物理er図-人の判断と回答履歴) ｜ [取消しの確認](#物理er図-取消しの確認とリモート操作) ｜ [打ち消しと検証](#物理er図-変更の打ち消しと検証) ｜ [接続と回答](#物理er図-プロジェクトとrunnerの対応) |
| 構成マップと影響範囲（10表） | [管理と版](#物理er図-構成マップの管理単位と版) ｜ [要素と関係](#物理er図-構成要素とその版の関係) ｜ [解析と下書き](#物理er図-初期マップの解析と下書き) ｜ [影響範囲](#物理er図-構成マップの変更と影響範囲) |
| 検証と成果物（5表） | [根拠と成果物](#物理er図-判断の根拠と成果物) ｜ [検証記録と監査](#物理er図-検証記録と監査の範囲) |
| バックアップと復元（4表） | [復元世代](#物理er図-バックアップと復元世代) ｜ [削除と復元](#物理er図-プロジェクトの削除と復元) |

各図は主な列と外部キーを抜粋しています。複合外部キーも1組につき1本の線です。型の末尾の「?」はNULL可、TSTZはタイムゾーン付き日時です。

### 第2リリースの論理ER図

[顧客プロジェクトの改善提案](#論理er図-顧客プロジェクトの改善提案) ｜ [報告とお問い合わせ](#論理er図-報告とお問い合わせ)。要件で決まった関係を示し、未確定のテーブル名や外部キーは置いていません。

**参照** [データベース全体図](#データベース全体図) ｜ [別冊 テーブル定義書](./tables.md) ｜ [データベース概要](#データベース概要)

### 物理ER図 依頼と契約の承認

依頼に対して作れる契約の起点は最大1件です。契約を改訂するときは同じ起点に新しい版を追加し、その版に対する判断を記録します。

![依頼と契約の物理ER図。requestsとcontract_rootsは1対0または1。契約の起点から複数の版を、各版から複数の承認記録をたどれる。](../diagrams/contract-er.svg)

契約版と承認記録を結ぶ `0..N` は、判断の履歴全体の件数です。`decision` が `APPROVED` の行は契約版ごとに最大1件です。

**参照** [版管理の規則](#依頼からチケットまでの版管理) ｜ [計画とチケットの依存関係](#物理er図-計画とチケットの依存関係) ｜ [図の一覧](#機能別の物理er図) ｜ [依頼](./tables.md#requests)・[契約の起点](./tables.md#contract_roots)・[契約版](./tables.md#contract_versions)・[承認記録](./tables.md#approvals)

### 物理ER図 計画とチケットの依存関係

計画は依頼と承認済みの契約版をそれぞれ参照します。

![計画と依存関係の物理ER図。task_plansはrequestsとcontract_versionsを、tasksはtask_plansを参照する。task_dependenciesの待つ側と先行側がそれぞれtasksを参照する。](../diagrams/plan-er.svg)

実装が調査の完了を待つ場合、`task_id` は実装、`depends_on_task_id` は調査のIDです。両方とも同じプロジェクトの `tasks.task_id` を参照します。

**参照** [再調査時の扱い](#依頼からチケットまでの版管理) ｜ [チケットの受領と実行](#物理er図-チケットの受領と実行) ｜ [図の一覧](#機能別の物理er図) ｜ [依頼](./tables.md#requests)・[契約版](./tables.md#contract_versions)・[計画](./tables.md#task_plans)・[チケット](./tables.md#tasks)・[チケットの依存関係](./tables.md#task_dependencies)

### 物理ER図 チケットの受領と実行

実行履歴から、どのチケットをどの受領で実行し、どの契約版を使ったかを直接たどれます。再開するときは新しい実行を記録します。

![受領と実行の物理ER図。claimsはtasksを参照し、executionsはtasks、claims、contract_versionsを個別の複合外部キーで参照する。](../diagrams/claim-er.svg)

`attempt_number` は受領ごとの試行番号です。同じチケットに実行履歴が複数あっても、`STARTING` または `RUNNING` の行は合わせて最大1件です。

**参照** [受領の確定](#受領を確定するトランザクション) ｜ [実行枠と変更範囲の予約](#物理er図-実行枠と変更範囲の予約) ｜ [図の一覧](#機能別の物理er図) ｜ [チケット](./tables.md#tasks)・[受領履歴](./tables.md#claims)・[実行](./tables.md#executions)・[契約版](./tables.md#contract_versions)

### 物理ER図 実行枠と変更範囲の予約

実行枠の使用権と変更範囲の予約は、それぞれがチケットと受領を参照します。どの受領で確保したかは `claim_id` で照合できます。

![実行枠と変更範囲の物理ER図。leasesとchange_reservationsは、それぞれtask_idでチケットを、claim_idで受領を参照する。どの参照にもproject_idを含む。](../diagrams/reservation-er.svg)

実行枠を解放しても、Git操作の結果が未確認なら変更範囲の予約を残します。解放済みの履歴を含む件数と、同時に保持できる件数は異なります。

**参照** [同時に保持できる件数](#受領を確定するトランザクション) ｜ [図の一覧](#機能別の物理er図) ｜ [チケット](./tables.md#tasks)・[受領履歴](./tables.md#claims)・[実行枠の使用権](./tables.md#leases)・[変更範囲の予約](./tables.md#change_reservations)

### 物理ER図 認証とログインの復元世代

ログインを開始したときの認証状態と、ログイン後のセッションには、どちらにも復元世代が残ります。

![認証とログインの復元世代。oauth_states の restore_generation が restore_generations の generation を参照。application_sessions の restore_generation が restore_generations の generation を参照。restore_generations の activated_by_user_id が users の user_id を参照。](../diagrams/er-login.svg)

復元世代を有効にした人とログインした人は別の役割です。ログインした人はセッションの user_id で特定します。

**参照** [図の一覧](#機能別の物理er図) ｜ [復元世代](./tables.md#restore_generations) ｜ [OAuth認証の状態](./tables.md#oauth_states) ｜ [ログインセッション](./tables.md#application_sessions) ｜ [利用者](./tables.md#users)

### 物理ER図 利用者の所属と追加の役割

どのプロジェクトの誰に役割を追加したのかは、所属の複合主キーから分かります。

![利用者の所属と追加の役割。memberships の user_id が users の user_id を参照。memberships の project_id が projects の project_id を参照。membership_additional_roles の project_id、user_id が memberships の project_id、user_id を参照。](../diagrams/er-membership.svg)

所属の user_id は参加者、changed_by_user_id は変更者です。図では参加者への参照を示します。

**参照** [図の一覧](#機能別の物理er図) ｜ [所属](./tables.md#memberships) ｜ [利用者](./tables.md#users) ｜ [プロジェクト](./tables.md#projects) ｜ [追加の役割](./tables.md#membership_additional_roles)

### 物理ER図 役割と操作権限

同じ名前の役割でも、プロジェクトが違えば別の役割です。参加時に指定した役割から許可する操作をたどれます。

![役割と操作権限。memberships の project_id、role_key が project_roles の project_id、role_key を参照。project_role_permissions の project_id、role_key が project_roles の project_id、role_key を参照。invites の project_id、role_key が project_roles の project_id、role_key を参照。](../diagrams/er-role.svg)

役割は project_id と role_key の組で識別します。操作ごとの権限はさらに operation_key で分かれます。

**参照** [図の一覧](#機能別の物理er図) ｜ [プロジェクト内の役割](./tables.md#project_roles) ｜ [所属](./tables.md#memberships) ｜ [操作権限](./tables.md#project_role_permissions) ｜ [招待](./tables.md#invites)

### 物理ER図 招待と確認コード

確認コードは、招待の対象と、確認する利用者を別々の列で参照します。

![招待と確認コード。confirmation_codes の project_id、invite_id が invites の project_id、invite_id を参照。confirmation_codes の user_id が users の user_id を参照。confirmation_codes の project_id が projects の project_id を参照。](../diagrams/er-invitation.svg)

コードの発行世代を示す generation と、復元前後を区別する restore_generation は用途が異なります。

**参照** [図の一覧](#機能別の物理er図) ｜ [確認コード](./tables.md#confirmation_codes) ｜ [招待](./tables.md#invites) ｜ [利用者](./tables.md#users) ｜ [プロジェクト](./tables.md#projects)

### 物理ER図 Runnerの登録と所有者

Runnerには所有者がいます。登録に使ったペアリングコードと登録後の端末認証情報は別々に記録します。

![Runnerの登録と所有者。pairing_codes の registered_runner_id が runners の runner_id を参照。runner_device_credentials の runner_id が runners の runner_id を参照。runners の owner_user_id が users の user_id を参照。](../diagrams/er-runner-registration.svg)

照合版の `registered_runner_id` は登録完了まで空です。第2リリースではコード発行時に本人、名前、置き換え時の旧IDを対応付けます。旧IDと新しい登録先を区別し、新登録と旧登録の失効を同時に確定します。

**参照** [図の一覧](#機能別の物理er図) ｜ [Runner](./tables.md#runners) ｜ [ペアリングコード](./tables.md#pairing_codes) ｜ [端末の認証情報](./tables.md#runner_device_credentials) ｜ [利用者](./tables.md#users)

### 物理ER図 Runnerの接続と利用可能なCLI

どの接続で報告されたCLIの利用状況かは、Runnerのセッションから確認できます。

![Runnerの接続と利用可能なCLI。runner_sessions の runner_id が runners の runner_id を参照。runner_cli_availability の runner_session_id が runner_sessions の runner_session_id を参照。runner_sessions の restore_generation が restore_generations の generation を参照。](../diagrams/er-runner-session.svg)

Runnerの識別子は端末を、セッションの識別子は接続を表します。復元前の情報は復元世代で区別します。

**参照** [図の一覧](#機能別の物理er図) ｜ [Runnerの接続](./tables.md#runner_sessions) ｜ [Runner](./tables.md#runners) ｜ [CLIの利用状況](./tables.md#runner_cli_availability) ｜ [復元世代](./tables.md#restore_generations)

### 物理ER図 リポジトリごとの実行許可

リポジトリとRunnerを結ぶ表で、どの端末に作業を許可したかを確認できます。

![リポジトリごとの実行許可。repository_runner_bindings の project_id、repository_id が repositories の project_id、repository_id を参照。repository_runner_bindings の runner_id が runners の runner_id を参照。repository_runner_bindings の project_id が projects の project_id を参照。](../diagrams/er-repository.svg)

リポジトリを参照するときには project_id を含めます。Runnerの所有者と、実行を許可した人も区別します。

**参照** [図の一覧](#機能別の物理er図) ｜ [リポジトリの実行許可](./tables.md#repository_runner_bindings) ｜ [リポジトリ](./tables.md#repositories) ｜ [Runner](./tables.md#runners) ｜ [プロジェクト](./tables.md#projects)

### 物理ER図 プロジェクトとRunnerの対応

プロジェクトへの接続と、個々のリポジトリに対する実行許可を別々に管理します。

![プロジェクトとRunnerの対応。runner_bindings の project_id が projects の project_id を参照。runner_bindings の runner_id が runners の runner_id を参照。task_decision_answers の project_id、runner_binding_id が runner_bindings の project_id、runner_binding_id を参照。](../diagrams/er-runner-binding.svg)

判断への回答がどの接続に基づくかを調べるときは、プロジェクトと接続のIDを組にして参照します。

**参照** [図の一覧](#機能別の物理er図) ｜ [プロジェクトへの接続](./tables.md#runner_bindings) ｜ [プロジェクト](./tables.md#projects) ｜ [Runner](./tables.md#runners) ｜ [操作への回答](./tables.md#task_decision_answers)

### 物理ER図 自動操作の設定と利用許可

プロジェクトごとに、自動で行うGit操作、AIの利用許可、Runner所有者が許可したアカウントを確認できます。

![自動操作の設定と利用許可。project_automation_settings の project_id が projects の project_id を参照。project_provider_permissions の project_id が projects の project_id を参照。runner_provider_account_permissions の project_id が projects の project_id を参照。](../diagrams/er-permission.svg)

実行時にどの許可を使ったかは、実行ごとに保存した許可の記録からたどれます。

**参照** [図の一覧](#機能別の物理er図) ｜ [プロジェクト](./tables.md#projects) ｜ [自動操作の設定](./tables.md#project_automation_settings) ｜ [プロジェクトの利用許可](./tables.md#project_provider_permissions) ｜ [所有者の利用許可](./tables.md#runner_provider_account_permissions)

### 物理ER図 依頼と相談の記録

相談のメッセージ、解決が必要な確認事項、契約の下書きは、同じ依頼を起点にして探せます。

![依頼と相談の記録。conversation_messages の project_id、request_id が requests の project_id、request_id を参照。clarifying_questions の project_id、request_id が requests の project_id、request_id を参照。contract_drafts の project_id、request_id が requests の project_id、request_id を参照。](../diagrams/er-conversation.svg)

下書きの履歴は複数残せます。状態が DRAFT の下書きだけは、同じプロジェクトの同じ依頼に最大1件です。

**参照** [図の一覧](#機能別の物理er図) ｜ [依頼](./tables.md#requests) ｜ [相談メッセージ](./tables.md#conversation_messages) ｜ [確認事項](./tables.md#clarifying_questions) ｜ [契約の下書き](./tables.md#contract_drafts)

### 物理ER図 相談の指示と処理結果

相談中の処理は、どの依頼に対する指示か、どのRunnerの接続を使ったか、どの結果が返ったかに分けて追えます。

![相談の指示と処理結果。request_conversation_commands の project_id、request_id が requests の project_id、request_id を参照。request_conversation_results の project_id、command_id が request_conversation_commands の project_id、command_id を参照。request_conversation_commands の runner_session_id が runner_sessions の runner_session_id を参照。](../diagrams/er-conversation-result.svg)

結果の対応先は project_id と command_id の組です。チケット実行中の操作結果とは保存先が異なります。

**参照** [図の一覧](#機能別の物理er図) ｜ [相談の処理指示](./tables.md#request_conversation_commands) ｜ [依頼](./tables.md#requests) ｜ [相談の処理結果](./tables.md#request_conversation_results) ｜ [Runnerの接続](./tables.md#runner_sessions)

### 物理ER図 契約版の対象と仕様の確認

契約の対象リポジトリと仕様意図の確認記録は、どの版に対するものかを特定できます。

![契約版の対象と仕様の確認。contract_repositories の project_id、contract_version_id が contract_versions の project_id、contract_version_id を参照。specification_intent_reviews の project_id、contract_version_id が contract_versions の project_id、contract_version_id を参照。task_plans の project_id、approved_contract_version_id が contract_versions の project_id、contract_version_id を参照。](../diagrams/er-contract-scope.svg)

計画から承認された版を引く列は approved_contract_version_id です。依頼の最新版とは限りません。

**参照** [図の一覧](#機能別の物理er図) ｜ [契約版](./tables.md#contract_versions) ｜ [契約の対象リポジトリ](./tables.md#contract_repositories) ｜ [仕様意図の確認](./tables.md#specification_intent_reviews) ｜ [計画](./tables.md#task_plans)

### 物理ER図 計画とチケットグループ

計画に属するグループを起点に、そこに含まれるチケットとダッシュボード用の表示を確認できます。

![計画とチケットグループ。task_groups の project_id、task_plan_id が task_plans の project_id、task_plan_id を参照。task_group_dashboard_display_bindings の project_id、task_group_id が task_groups の project_id、task_group_id を参照。tasks の project_id、task_group_id が task_groups の project_id、task_group_id を参照。](../diagrams/er-group.svg)

グループの表示に使う名前や参照元の版は、グループ内のチケットとは別に記録します。

**参照** [図の一覧](#機能別の物理er図) ｜ [チケットグループ](./tables.md#task_groups) ｜ [計画](./tables.md#task_plans) ｜ [グループの表示](./tables.md#task_group_dashboard_display_bindings) ｜ [チケット](./tables.md#tasks)

### 物理ER図 チケットの対象と追加提案

チケットから、作業するリポジトリ、コメント、Workerが提案した追加作業の作成予約をたどれます。

![チケットの対象と追加提案。task_repositories の project_id、task_id が tasks の project_id、task_id を参照。task_comments の project_id、task_id が tasks の project_id、task_id を参照。worker_task_proposal_reservations の project_id、task_id が tasks の project_id、task_id を参照。](../diagrams/er-task-resources.svg)

追加作業の作成予約は実行中の作業を調整するための記録です。第2リリースの「AIからの提案」とは区別します。

**参照** [図の一覧](#機能別の物理er図) ｜ [チケット](./tables.md#tasks) ｜ [作業対象リポジトリ](./tables.md#task_repositories) ｜ [コメント](./tables.md#task_comments) ｜ [追加チケットの作成予約](./tables.md#worker_task_proposal_reservations)

### 物理ER図 工程と状態の履歴

チケット内部の工程と外から見た状態の変化は、別々の履歴から確認できます。

![工程と状態の履歴。task_process_history の project_id、task_id が tasks の project_id、task_id を参照。task_state_history の project_id、task_id が tasks の project_id、task_id を参照。task_dependency_notifications の project_id、dependent_task_id が tasks の project_id、task_id を参照。](../diagrams/er-task-history.svg)

依存先の通知では dependent_task_id が待つ側、source_task_id が通知の発端です。図では待つ側を結びます。

**参照** [図の一覧](#機能別の物理er図) ｜ [チケット](./tables.md#tasks) ｜ [工程履歴](./tables.md#task_process_history) ｜ [状態の履歴](./tables.md#task_state_history) ｜ [依存先の通知](./tables.md#task_dependency_notifications)

### 物理ER図 待ち順と競合の判定

チケットが受領できないときは、待ち行列の位置、競合判定の結果、解消を待っている原因を確認します。

![待ち順と競合の判定。task_queue_entries の project_id、task_id が tasks の project_id、task_id を参照。conflict_decisions の project_id、task_id が tasks の project_id、task_id を参照。blockers の project_id、task_id が tasks の project_id、task_id を参照。](../diagrams/er-queue.svg)

同じプロジェクトの同じチケットに対して、状態が QUEUED の行は最大1件です。以前の待ち行列の記録は残せます。

**参照** [図の一覧](#機能別の物理er図) ｜ [チケット](./tables.md#tasks) ｜ [待ち行列](./tables.md#task_queue_entries) ｜ [競合の判定](./tables.md#conflict_decisions) ｜ [待機の原因](./tables.md#blockers)

### 物理ER図 実行指示と再開地点

一度の実行には、Runnerに渡す指示と、その後の出来事、再開のために保持する情報があります。

![実行指示と再開地点。command_outbox の project_id、execution_id が executions の project_id、execution_id を参照。execution_events の project_id、execution_id が executions の project_id、execution_id を参照。checkpoint_metadata の project_id、execution_id が executions の project_id、execution_id を参照。](../diagrams/er-checkpoint.svg)

保存済みの再開地点は、同じプロジェクト・チケット・実行の組に最大1件です。条件は状態が SAVED のときに適用されます。

**参照** [図の一覧](#機能別の物理er図) ｜ [実行](./tables.md#executions) ｜ [実行指示](./tables.md#command_outbox) ｜ [実行イベント](./tables.md#execution_events) ｜ [再開地点](./tables.md#checkpoint_metadata)

### 物理ER図 指示に対する操作結果

届いた結果がどの実行、指示、Runnerの接続に属するかを別々に確認できます。

![指示に対する操作結果。operation_results の project_id、command_id が command_outbox の project_id、command_id を参照。operation_results の project_id、execution_id が executions の project_id、execution_id を参照。operation_results の runner_session_id が runner_sessions の runner_session_id を参照。](../diagrams/er-result.svg)

実行は複数の指示を持ち得ます。結果を照合するときは実行IDだけでまとめず、指示IDと接続も確認します。

**参照** [図の一覧](#機能別の物理er図) ｜ [操作結果](./tables.md#operation_results) ｜ [実行指示](./tables.md#command_outbox) ｜ [実行](./tables.md#executions) ｜ [Runnerの接続](./tables.md#runner_sessions)

### 物理ER図 実行時に使った利用許可

実行時点の許可記録を起点に、プロジェクトによる許可とRunner所有者による許可をたどれます。

![実行時に使った利用許可。execution_policy_snapshots の project_id、execution_id が executions の project_id、execution_id を参照。execution_policy_snapshots の project_id、project_provider_permission_id が project_provider_permissions の project_id、project_provider_permission_id を参照。execution_policy_snapshots の project_id、runner_provider_account_permission_id が runner_provider_account_permissions の project_id、runner_provider_account_permission_id を参照。](../diagrams/er-execution-permission.svg)

許可を後で変更しても当時の条件を確認できるよう、実行時に参照した版を記録します。

**参照** [図の一覧](#機能別の物理er図) ｜ [実行時の利用許可](./tables.md#execution_policy_snapshots) ｜ [実行](./tables.md#executions) ｜ [プロジェクトの利用許可](./tables.md#project_provider_permissions) ｜ [所有者の利用許可](./tables.md#runner_provider_account_permissions)

### 物理ER図 統合操作と利用先の監査

実行の記録から、統合処理の指示、AIの利用先の監査記録、実行した端末の接続を確認できます。

![統合操作と利用先の監査。runner_finalizer_commands の project_id、execution_id が executions の project_id、execution_id を参照。execution_provider_audits の project_id、execution_id が executions の project_id、execution_id を参照。executions の runner_id、runner_session_id が runner_sessions の runner_id、runner_session_id を参照。](../diagrams/er-finalizer.svg)

接続への参照は2本あります。図ではRunnerとセッションの組を結び、セッション単独の参照はテーブル定義に示します。

**参照** [図の一覧](#機能別の物理er図) ｜ [実行](./tables.md#executions) ｜ [統合処理の指示](./tables.md#runner_finalizer_commands) ｜ [利用先の監査](./tables.md#execution_provider_audits) ｜ [Runnerの接続](./tables.md#runner_sessions)

### 物理ER図 人の判断と回答履歴

判断を求めたチケットと実行を起点に、人がどの順序で何を決めたかを追えます。

![人の判断と回答履歴。human_gates の project_id、task_id が tasks の project_id、task_id を参照。human_gates の project_id、execution_id が executions の project_id、execution_id を参照。human_gate_decisions の project_id、human_gate_id が human_gates の project_id、human_gate_id を参照。](../diagrams/er-gate.svg)

同じプロジェクトの同じチケットで状態が OPEN の判断待ちは最大1件です。過去の判断は履歴に残ります。

**参照** [図の一覧](#機能別の物理er図) ｜ [判断待ち](./tables.md#human_gates) ｜ [チケット](./tables.md#tasks) ｜ [実行](./tables.md#executions) ｜ [判断の履歴](./tables.md#human_gate_decisions)

### 物理ER図 取消しの確認とリモート操作

取消し操作の引き継ぎには、どの確認に基づくか、どのリモートの変更を扱うか、どの実行かを記録します。

![取消しの確認とリモート操作。remote_cancel_handoffs の project_id、cancel_review_id が cancel_reviews の project_id、cancel_review_id を参照。remote_cancel_handoffs の project_id、binding_id が remote_cancel_target_bindings の project_id、binding_id を参照。remote_cancel_handoffs の project_id、execution_id が executions の project_id、execution_id を参照。](../diagrams/er-cancel.svg)

操作の順序と依存先を調べるときは sequence と depends_on_operation_id を確認します。

**参照** [図の一覧](#機能別の物理er図) ｜ [取消し操作の引き継ぎ](./tables.md#remote_cancel_handoffs) ｜ [取消しの確認](./tables.md#cancel_reviews) ｜ [取消し対象の特定](./tables.md#remote_cancel_target_bindings) ｜ [実行](./tables.md#executions)

### 物理ER図 変更の打ち消しと検証

統合した変更を打ち消す場合は、対象となる変更と検証時点の記録を結び、終了を確定する操作から参照します。

![変更の打ち消しと検証。cancel_revert_bindings の project_id、remote_target_binding_id が remote_cancel_target_bindings の project_id、binding_id を参照。cancel_terminal_applications の project_id、revert_binding_id が cancel_revert_bindings の project_id、binding_id を参照。cancel_revert_bindings の project_id、source_snapshot_id が verification_snapshots の project_id、snapshot_id を参照。](../diagrams/er-revert.svg)

図では打ち消す前の source_snapshot_id を示します。打ち消した後は post_revert_snapshot_id が同じ表を参照します。

**参照** [図の一覧](#機能別の物理er図) ｜ [取り消し後の検証](./tables.md#cancel_revert_bindings) ｜ [取消し対象の特定](./tables.md#remote_cancel_target_bindings) ｜ [取消しの確定](./tables.md#cancel_terminal_applications) ｜ [検証時点の記録](./tables.md#verification_snapshots)

### 物理ER図 構成マップの管理単位と版

プロジェクトを起点に、構成マップの管理状態、各版、版をまたぐ構成要素の識別情報を確認できます。

![構成マップの管理単位と版。map_roots の project_id が projects の project_id を参照。map_versions の project_id が projects の project_id を参照。map_nodes の project_id が projects の project_id を参照。](../diagrams/er-map.svg)

管理単位と各版はそれぞれプロジェクトを参照します。両者を直接結ぶ外部キーはありません。

**参照** [図の一覧](#機能別の物理er図) ｜ [プロジェクト](./tables.md#projects) ｜ [マップの管理単位](./tables.md#map_roots) ｜ [構成マップの版](./tables.md#map_versions) ｜ [構成要素](./tables.md#map_nodes)

### 物理ER図 構成要素とその版の関係

構成要素の識別子が同じでも、表示名や親子関係は版によって変わります。要素間の関係は同じ版の中で記録します。

![構成要素とその版の関係。map_version_nodes の project_id、map_node_id が map_nodes の project_id、map_node_id を参照。map_version_nodes の project_id、map_version_id が map_versions の project_id、map_version_id を参照。map_edges の project_id、map_version_id、source_node_id が map_version_nodes の project_id、map_version_id、map_node_id を参照。](../diagrams/er-map-node.svg)

図では関係の始点を示します。終点も同じ版を使い、source_node_id の代わりに target_node_id で要素を参照します。

**参照** [図の一覧](#機能別の物理er図) ｜ [版ごとの構成要素](./tables.md#map_version_nodes) ｜ [構成要素](./tables.md#map_nodes) ｜ [構成マップの版](./tables.md#map_versions) ｜ [要素間の関係](./tables.md#map_edges)

### 物理ER図 初期マップの解析と下書き

初期マップの下書きから、どこに解析を割り当てたか、基準にした版、確定までの操作履歴を確認できます。

![初期マップの解析と下書き。baseline_drafts の project_id、analysis_binding_id が analysis_bindings の project_id、analysis_binding_id を参照。baseline_draft_history の project_id、baseline_draft_id が baseline_drafts の project_id、baseline_draft_id を参照。baseline_drafts の project_id、base_map_version_id が map_versions の project_id、map_version_id を参照。](../diagrams/er-analysis.svg)

基準となる版への参照と下書き自体の識別子を区別すると、どの時点から編集したのかを追えます。

**参照** [図の一覧](#機能別の物理er図) ｜ [初期マップの下書き](./tables.md#baseline_drafts) ｜ [解析の割当](./tables.md#analysis_bindings) ｜ [下書きの履歴](./tables.md#baseline_draft_history) ｜ [構成マップの版](./tables.md#map_versions)

### 物理ER図 構成マップの変更と影響範囲

構成マップの版を指定すると、その版で判定したチケットの影響範囲と根拠を調べられます。

![構成マップの変更と影響範囲。task_impacts の project_id、map_version_id が map_versions の project_id、map_version_id を参照。map_change_sets の project_id、base_map_version_id が map_versions の project_id、map_version_id を参照。evidence の project_id、map_version_id が map_versions の project_id、map_version_id を参照。](../diagrams/er-impact.svg)

変更の記録については、変更の基準にした版を結んでいます。影響範囲が参照する構成要素はテーブル定義から確認できます。

**参照** [図の一覧](#機能別の物理er図) ｜ [構成マップの版](./tables.md#map_versions) ｜ [チケットの影響範囲](./tables.md#task_impacts) ｜ [マップ変更の記録](./tables.md#map_change_sets) ｜ [証跡](./tables.md#evidence)

### 物理ER図 判断の根拠と成果物

判断の根拠から、関係する契約版、実行、添付した成果物をたどります。どの関連先が必須かは線の両端で確認できます。

![判断の根拠と成果物。evidence の project_id、artifact_id が artifact_metadata の project_id、artifact_id を参照。evidence の project_id、execution_id が executions の project_id、execution_id を参照。evidence の project_id、contract_version_id が contract_versions の project_id、contract_version_id を参照。](../diagrams/er-evidence.svg)

添付の内容を識別する情報や検査結果は成果物の管理情報にあります。ファイル本体の保存場所は成果物領域です。

**参照** [図の一覧](#機能別の物理er図) ｜ [証跡](./tables.md#evidence) ｜ [成果物の管理情報](./tables.md#artifact_metadata) ｜ [実行](./tables.md#executions) ｜ [契約版](./tables.md#contract_versions)

### 物理ER図 検証記録と監査の範囲

プロジェクトを起点に、検証時点の記録、操作の監査、成果物の削除を再開するための情報を確認できます。

![検証記録と監査の範囲。artifact_cleanup_recovery の project_id が projects の project_id を参照。audit_events の project_id が projects の project_id を参照。verification_snapshots の project_id が projects の project_id を参照。](../diagrams/er-audit.svg)

検証時点の記録は実行IDや契約版IDも保持しますが、外部キーで参照するのはプロジェクトだけです。

**参照** [図の一覧](#機能別の物理er図) ｜ [プロジェクト](./tables.md#projects) ｜ [成果物の削除処理](./tables.md#artifact_cleanup_recovery) ｜ [監査イベント](./tables.md#audit_events) ｜ [検証時点の記録](./tables.md#verification_snapshots)

### 物理ER図 バックアップと復元世代

バックアップを取得した世代、Runnerに指示を出した世代、再開地点を保存した世代を照合できます。

![バックアップと復元世代。backup_generations の restore_generation が restore_generations の generation を参照。command_outbox の restore_generation が restore_generations の generation を参照。checkpoint_metadata の restore_generation が restore_generations の generation を参照。](../diagrams/er-recovery.svg)

バックアップの世代IDは保存した一式を識別します。復元世代は復元前後の処理を区別するために使います。

**参照** [図の一覧](#機能別の物理er図) ｜ [復元世代](./tables.md#restore_generations) ｜ [バックアップ世代](./tables.md#backup_generations) ｜ [実行指示](./tables.md#command_outbox) ｜ [再開地点](./tables.md#checkpoint_metadata)

### 物理ER図 プロジェクトの削除と復元

削除処理を再開するための記録と、削除が済んだプロジェクトのIDを保持する表を分けます。

![プロジェクトの削除と復元。backup_generations の project_id が projects の project_id を参照。project_deletion_recovery の project_id が projects の project_id を参照。削除済みIDの記録表には外部キーなし。](../diagrams/er-deletion.svg)

`backup_project_deletions` は `projects` の行を削除した直後にトリガーでIDを記録します。削除後もIDを残すため、元の行への外部キーはありません。バックアップ取得後の削除は、S3の現行台帳で確認します。

**参照** [図の一覧](#機能別の物理er図) ｜ [プロジェクト](./tables.md#projects) ｜ [バックアップ世代](./tables.md#backup_generations) ｜ [プロジェクト削除の再開](./tables.md#project_deletion_recovery) ｜ [削除済みプロジェクト](./tables.md#backup_project_deletions)

### 論理ER図 顧客プロジェクトの改善提案

同じプロジェクトで原因と必要な修正が一致する事例は、一つの提案にまとめます。元のチケットと提案の組ごとに、出典へのリンクを1件だけ残します。

![同じ改善提案に複数の出典を関連付ける。提案から作る依頼は採用前は0件、採用後は1件。採用を先に確定したプロジェクト管理者が依頼者になる。](../diagrams/logical-improvement.svg)

提案と採用先の依頼は1対0または1です。採用を最初に確定した管理者が依頼者になります。見送り後も出典を追加し、判断の履歴を保持します。

#### 改善解析と採用の物理設計案

[AWOP-17-18-C1](../../implementation-tasks/17-phase-2/tickets/AWOP-17-18-C1.md) で決定したのは、報告を個別に受け付けて管理者の一覧でまとめることです。以下のテーブル構成は移行前の設計案で、照合版 `82266bea7c` の84表に含まれません。各表の `project_id` は `projects` を参照します。表中の主キー、一意キー、プロジェクト内の複合外部キーは `project_id` を先頭に補って読みます。IDは既存表と同じTEXT型です。

| 追加する表 | 主キー | 記録と制約 |
| --- | --- | --- |
| `improvement_analyses` | `analysis_id` | 操作者と実行先は `memberships`、`runner_bindings` を参照。開始日・終了日、時間帯、状態、版、復元世代、再開地点、停止箇所と理由を保存。接続時は `(runner_id, runner_session_id)` で `runner_sessions` を参照。 |
| `improvement_operations` | `operation_id, sequence` | 操作の種類、主体、対象、入力の照合値、確定結果の参照を保存。単発は連番0。Runnerへの指示は `analysis_id` で解析、または `execution_id` で実行を参照。 |
| `improvement_submissions` | `operation_id, sequence` | 提案を送った操作と集約先の `proposal_id` を参照し、各報告の公開可能な本文4項目を保存。再送時は同じ行を使う。 |
| `improvement_submission_events` | `operation_id, sequence, execution_event_id` | 報告と個別の発生記録を結び付ける。出典が重なっても、どの報告から届いたかをたどれる。 |
| `improvement_occurrences` | `execution_event_id` | `execution_events` の元の出来事を参照。やり直した工程、当時の検証・評価の根拠（`evidence_id`）、手順・設定の対象と使用版（`target_key, used_revision`）を記録。版不明はNULL。 |
| `improvement_proposals` | `proposal_id` | 対象区分、現在の本文版、採否、更新用の版を保持。原因と必要な修正を識別する `(cause_key, fix_key)` を一意にする。両列はNOT NULL。対象をキーに含め、原因未確定なら元の事例IDを仮キーにする。 |
| `improvement_proposal_versions` | `proposal_id, body_version` | 提案を参照し、発生箇所、問題、改善案、確認方法を空欄不可で追記保存。出典の追加では本文を変えない。 |
| `improvement_sources` | `proposal_id, task_id` | 提案と `tasks` を参照。開発中の検出と手動解析で同じリンクを使う。 |
| `improvement_source_events` | `proposal_id, execution_event_id` | 発生記録と、`task_id` を含む出典の組を参照。元の実行のTaskと一致することを確認し、同じTaskの別の手戻りも残す。 |
| `improvement_decisions` | `proposal_id, decision_no` | `(proposal_id, body_version)` で本文版、`user_id` で管理者の所属を参照し、判断と日時を記録。見送りは理由必須・依頼なし、採用は `requests` への参照必須とするCHECKを置く。`request_id` はNULL可で一意、採用行だけ `proposal_id` にも一意索引を置く。 |
| `improvement_checks` | `contract_version_id, check_id` | 採用行の `request_id` と `contract_versions` を参照。承認版の `validation_requirements` 内で、確認手順と期待結果を特定する項目IDを固定。 |
| `improvement_check_assignments` | `contract_version_id, check_id, task_id` | 承認版の検証項目と、その項目を担当する `tasks` を参照。計画の検証時に対応を決め、Taskと同時に保存。 |
| `improvement_check_results` | `execution_id, check_id, evidence_id` | `executions`、担当の組 `(contract_version_id, check_id, task_id)`、`evidence` を参照。担当Runnerの実測内容、合否、失敗理由を `evidence.safe_summary` に保存。 |
| `improvement_applications` | `proposal_id, target_key, applied_revision` | 採用した提案と改善Taskの統合根拠（`evidence_id`）を参照。適用を確認した対象、版、適用日時（`applied_at`）を記録。 |

**期間と予約**　`execution_events` に索引 `(project_id, occurred_at)` を追加し、予約時の時間帯で開始日零時以上、終了日の翌日零時未満の発生を検索します。受信日時は使いません。作成日の古いTaskも含め、翌日の再送は同じ実行・イベント連番で元の1件を参照します。単なる不合格や通信再開は数えません。当時の実行から `executions.contract_version_id` をたどり、検証根拠のTask・実行・契約版も照合します。

通常の[受領](#受領を確定するトランザクション)と解析開始は同じ `runners` 行をロックし、保持中の `leases` と解析の使用枠を双方から確認します。枠を保持する解析にはプロジェクトをまたいで `runner_id` 単独の部分一意索引を置きます。使用中なら予約のまま待ち、空いたら権限を再確認して開始します。終了・停止時は枠を解放します。元のTaskの受領や実行は作りません。

**同時更新**　[操作ごと](../api/README.md#操作設計-手戻りの解析と改善提案)に対象と現在の権限・世代を照合し、操作キーの確保から結果の保存までを一つのトランザクションにします。失効処理と同じ所属・許可行をロックし、確定時にも再確認します。同じ操作キーの再送は主体・対象・内容の一致を条件に、現在の閲覧権限で元の結果を返します。失敗時はその回の変更だけを戻します。

1. 2台がA・BとB・Cを送ったら、Control Planeが両方の原因と修正を同じ規則で正規化します。同じ原因・修正の提案を `ON CONFLICT DO NOTHING` で挿入し、次の文で対象行をロックします。出典をTask ID順に追加し、重複したリンクだけを飛ばします。Bのリンクが既にあっても別の発生記録は追加します。別の操作として届いた2件の報告はそれぞれ保存し、同じ送信の再試行なら保存済みの結果を返します。管理者の一覧には提案1件、詳細には報告2件とA・B・C各1件のリンクが残り、見送り理由も消えません。別プロジェクトや修正の異なる事例は別の提案です。
2. 採否は提案行をロックし、採用済みなら新規作成を止めます。未採用なら表示時の本文版と更新用の版を照合します。管理者Aが先に確定した場合、Aを `requester_user_id` とする非公開の `requests` 1件、採用行、提案の状態更新が一緒に残ります。Bには「採用済み」だけを返します。見送り後の再検討は最新の版で行います。
3. 取消し（依頼の取り下げ）と承認は同じ依頼行をロックし、本人・状態・期待版を再確認します。取り下げが先なら `withdrawn_at` を記録して承認を拒み、採用行を残して再送での再作成を防ぎます。承認が先なら取り下げを拒みます。

**承認から再発まで**　採用行が参照する本文4項目を依頼の初期内容とし、契約案の検証項目に提案ID・本文版・確認方法を対応付けます。`requests → contract_roots → contract_versions` で同じ依頼の契約案かを確認します。確認方法が欠落したり別の提案版の項目に替わったりした場合は承認を拒否します。本人の `approvals`、検証項目との対応、依頼の更新を同時に確定します。再承認では新しい版に対応を追加し、過去の版は残します。

計画の検証時に `task_plans` の依頼と承認版（`request_id, approved_contract_version_id`）を照合し、各検証項目を実行範囲に含む担当Taskに割り当てます。担当のない項目や範囲外の割り当てがあれば計画を拒否します。再承認後も以前の対応は残します。結果の保存時は実行と根拠が同じ担当Task・契約版・項目に属することを確かめ、別の試行の結果を流用しません。照会は担当の組を起点に実行と結果をたどります。たとえば実装だけに割り当てた項目に結果がなければ、実装Taskは未実施、同じ計画の調査Taskは対象外です。

再発は `improvement_source_events` から発生時の原因と対象を特定し、同じプロジェクトの同じ `cause_key` と `target_key` を持つ改善の適用記録を探します。新たな修正案が異なっても、元の改善との照合には `fix_key` や提案IDの一致を求めません。原因が確定し、発生時刻が適用後であり、当時の実行記録の `used_revision` が `applied_revision` と一致した場合だけ元の改善に「改善後に再発」と表示します。旧版・不明・適用の裏付けがない場合はリンクだけです。

**移行**　DB・API担当が公表済みの契約と[操作案](../api/README.md#改善提案の操作案)を照合し、設計承認後に親表から順に追加します。既存行は書き換えず、過去分は共有記録から発生と当時の根拠を特定できる分だけ対応付けます。重複、孤立、別プロジェクト参照がなく、旧版の通常依頼も扱えることを確認してから有効化します。DDLの失敗はロールバックします。

**復旧**　有効化後の異常時は改善の受付と配信を止め、追加表と作成済み依頼を保全します。採用由来の依頼がある間は検証項目の照合を省く旧処理に戻さず、修正後に操作記録と依頼・承認を突き合わせます。[復元](#データの保持と削除)時は削除済みの対象を除外し、旧世代の予約・指示・結果を再利用しません。復元世代の更新と同じトランザクションで、旧世代の未終了の解析を失効させ、使用枠を解放します。履歴は残します。旧世代の終了通知を待たず、保持枠が残っていないことと通常の復元条件を確認してから受付を再開します。失敗時は受付を停止したままにします。

**参照** [図の一覧](#機能別の物理er図) ｜ [提案の集約](../../requirements/15-improvement-proposals.md#233-aiからの提案) ｜ [採用と見送り](../../requirements/15-improvement-proposals.md#235-採用と見送り) ｜ [報告とお問い合わせ](#論理er図-報告とお問い合わせ)

### 論理ER図 報告とお問い合わせ

報告元の改善チケット1件に対して、受付済みのお問い合わせは最大1件です。報告確定時に元の本文4項目を固定し、受付側には手順名・症状・改善案と報告時のプロジェクト名を保持します。

![1回の報告に対し、受付前はお問い合わせ0件、受付後は1件。集約後は複数のお問い合わせが同じAWOP側の提案に対応できる。](../diagrams/logical-feedback.svg)

#### 報告とお問い合わせの物理設計案

[AWOP-17-19-C1](../../implementation-tasks/17-phase-2/tickets/AWOP-17-19-C1.md) の移行前の案です。照合版の84表に新設表は含まれません。[顧客側の設計案](#改善解析と採用の物理設計案)の `improvement_submissions` はプロジェクト内の個々の検出記録です。AWOPへの報告単位はそれらをまとめた `improvement_proposals` のうち、対象がAWOP本体の提案1件です。通常の採否・依頼作成から除外します。

報告と受付記録は顧客側、問い合わせ以降はAWOP開発プロジェクト側に置きます。新設表のプロジェクト内のキーには所属先の `project_id` を先頭に補います。IDはTEXT型とし、名称で参照先を決めません。

| 表 | 主キー | 保存する値と制約 |
| --- | --- | --- |
| `feedback_reports` | `proposal_id` | 確定ごとに新しい一意の `report_id` を発行。`(proposal_id, body_version)` で追記専用の `improvement_proposal_versions` を参照し、報告時のプロジェクト名、報告者の利用者ID、確定日時を保存。所属解除で削除しない。 |
| `feedback_receipts` | `proposal_id` | `(proposal_id, report_id)` で報告の同じ組の一意キーを参照。受付日時と通知対象の有無を記録。開発プロジェクトIDと `inquiry_id` の組は全体で一意とし、問い合わせを参照する。削除時に報告元を置換するための内部対応で、顧客には返さない。 |
| `inquiries` | `inquiry_id` | 独立したIDを発行。本文はAWOPの手順名、症状、改善案、報告時点のプロジェクト名の4項目。顧客側への外部キー、報告者、確認方法、元提案・Taskへのリンクを持たない。 |
| `inquiry_links` | `inquiry_id` | 問い合わせと本体提案を参照。自動・手動の区分と更新版を保存。1件の問い合わせに現在の紐付けは最大1件。 |
| 既存の [`audit_events`](./tables.md#audit_events) | `audit_event_id`（全体で一意） | [閲覧](../../requirements/16-awop-feedback.md#243-お問い合わせの閲覧)と移動のたびにAWOP管理者であることを確認し、開発プロジェクト側に実行者（`actor_kind` は管理者、`actor_id` は管理者ID）、日時、対象種別と問い合わせIDを記録。本文・報告元名を複製せず、Task・実行の参照はNULL。 |

**報告の確定**　Control Planeはプロジェクト、対象の所属、元提案の順に行をロックし、権限変更・削除・本文編集との競合を防ぎます。確定時に現管理者、確認した本文版・更新版・名称を照合し、報告を挿入して提案の更新版を進めます。報告行がある間は受付後も、利用者・AIともに発生箇所、問題の内容、改善案、確認方法の変更と本文版の差し替えを禁止します。報告状況、再発、出典リンクは更新できます。

**受付の排他**　報告行もロックし、指定した報告IDが現行で受付行がない場合だけ、次のどちらかを1トランザクションで確定します。失敗時は全変更を戻します。

1. 取消しが先なら、現在の管理者が報告行を削除し、元提案の更新版を進めます。再確認後の報告IDは異なるため、旧IDで遅れて届いた収集・取消しは無効です。
2. 収集が先なら、削除状態を再確認し、固定版の先頭3項目と確定時の名称から問い合わせを作成します。受付行の挿入で元提案を「受付済み」にし、更新版を進めます。報告者が参加中なら同じ受付キーで通知を1件だけ記録します。受付行があれば取消し・再報告を拒み、再収集では問い合わせも通知も増やしません。

#### 本体提案とIssue作成の記録

| 開発側の表 | 主キー（開発プロジェクト内） | 保存する値と制約 |
| --- | --- | --- |
| `core_proposals` | `core_id` | 起票元（新規は問い合わせのみ）、現在の本文版、更新版、採否、判断者・日時、判断対象版を保持。原因と必要な修正の組に一意制約を置く。 |
| `core_versions` | `core_id, version` | 提案を参照し、手順名・症状・改善案を追記保存。既存の確認方法や過去の判断を保持する。 |
| `core_issue_operations` | `operation_id` | 作成・終了を区別し、提案ID、本文版・期待版、固定の宛先、入力の照合値、状態を記録。作成は受付処理、終了は操作した管理者と登録IDを記録。提案ごとの作成予約は一意。作成先とIssue ID・番号を照合し、別提案への重複登録を防ぐ。 |
| `inquiry_closures` | `inquiry_id` | 見送り時に対象とした報告チケットの内部記録。問い合わせID、当時の提案ID・版と紐付けの版、判断した管理者、操作ID、日時を保持。利用者向けの報告状況には使用しない。 |

**集約と移動**　受付後に問い合わせ行をロックし、紐付けがあれば自動処理を終えます。未処理なら3項目だけで照合し、同じ原因・修正の既存提案を使います。なければ一意制約で並行作成を防ぎ、競合時は確定した提案を取り直します。提案作成と紐付けを一緒に確定します。手動移動は同じロック下でAWOP管理者・移動先・期待版を照合し、紐付けだけを更新します。2社の問い合わせをまとめても各行は独立し、片方の移動後も再処理で戻らず、提案本文とIssueの対応は変わりません。

**新規提案と作成予約**　提案と最初の紐付け、Issue作成の予約を同じトランザクションで確定します。既存提案への追加と移動では作成を予約しません。AIやGitHubの応答を待つ間、DBのロックは保持しません。顧客情報を除外できなければ送信保留とします。AIの判定は初回送信に限り利用し、失敗時はラベルなしで作成します。優先度や修正内容の編集用データをAWOPに追加せず、過去の記録は残します。

**作成結果と採用**　作成先とIssueの識別子・番号を確認して提案に紐付け、採否は未決定のままにします。管理者の登録と権限、提案の版、Issueの対応を確認して採用を確定します。採用時に新たなGitHub操作はありません。

**見送り**　移動と同じ順序で対象をロックし、管理者、期待版、現在の紐付けとIssueを照合して終了操作を予約します。移動では両提案の版を進め、古い画面からの確定を拒みます。終了処理中は競合する移動・追加・採否を保留します。送信直前にも権限と対象を確認し、同じリポジトリの該当Issueを閉じたことを照合後、見送りと対象の報告チケットの終了記録をまとめて確定します。紐付けが0件でもIssueの終了は必要です。移動済みの報告、受付記録、顧客側の作業と通知には触れません。

**障害からの復旧**　作成・終了の応答紛失、送信後の保存失敗、古いバックアップからの復元では、提案・操作・作成先と外部の結果を照合します。対象を特定できない間は再送と競合操作を止めます。確定済みなら内部の記録だけを補い、未実行が確定した場合に限り同じ操作で再試行します。

**再送と移行**　[操作案](../api/README.md#操作設計-報告の確定とお問い合わせ)の更新は、所属先ごとに操作IDを一意にし、主体・操作種別・対象・入力の照合値と結果参照を同じトランザクションで記録します。顧客側の結果参照は元提案の報告状況までに限り、受付後の作業は公開しません。DB・API担当が移行前にキー、集約の判定規則と契約互換性を照合します。既存行から報告や受付を推定して補いません。

**参照** [図の一覧](#機能別の物理er図) ｜ [報告の確定](../../requirements/16-awop-feedback.md#241-報告の確認と確定) ｜ [取消しと受付](../../requirements/16-awop-feedback.md#242-取消しと受付) ｜ [提案への紐付け](../../requirements/16-awop-feedback.md#244-お問い合わせと改善提案の紐付け) ｜ [採用と検証](../../requirements/16-awop-feedback.md#245-採用と検証)

### AWOP管理者の登録と監査

管理者専用アカウントは通常利用者の [users](./tables.md#users) から独立させます。GitHubの数値IDやProjectの役割は参照しません。アカウント発行と権限付与は別々に記録します。以下は第2フェーズで追加する論理表です。

| 表 | キーと制約 | 用途 |
| --- | --- | --- |
| `awop_admin_accounts` | 個人別の `admin_id` が主キー。環境、表示名、本人確認の状態、管理者用パスキーとの対応、認証の世代を保持。通常の利用者への外部キーは持たない。 | IDは再利用しない。復旧時に認証の世代を更新し、従来のパスキーとセッションを無効にする。 |
| `awop_admin_passkeys` | 環境内で一意の資格情報ID、管理者ID、公開鍵、認証の世代、登録・失効日時を保存。 | 対象の管理者IDに属し、有効な世代のパスキーだけを使う。秘密鍵、指紋、顔の情報、端末の暗証番号は保存しない。 |
| `awop_administrators` | `admin_id` を主キーかつ管理者専用アカウントへの外部キーとする。種類は `SYSTEM_ADMIN` または `DEVELOPMENT_ADMIN`。`grant_id` は登録ごとに新しい一意値。 | 現在の復元世代の登録だけを有効とする。付与日時と復元世代を記録。解除後に同じ人を追加しても以前の権限では更新できない。 |
| `awop_admin_state` | 環境内で固定の1行。初回登録の完了、更新版、確認済み復元世代を管理。 | 移行で権限を自動付与しない。管理者が不在になっても初期状態に戻さない。 |
| `awop_admin_events` | イベントIDを主キーとし、復元世代と操作IDの組を一意にする。 | 初回登録、リンクの発行・再発行・取消し、登録完了、解除、復旧の履歴。環境、日時、主体の区分と個人ID、対象の管理者ID、変更前後の種類、操作、結果、登録IDを追記。認証情報と顧客情報を含めない。 |

登録待ちの人は有効な管理者に数えません。リンクの原文を保存せず、照合用のハッシュ、対象の管理者ID、承認済みの権限、発行者の登録ID、環境、認証と復元の世代、有効期限、使用・取消しの状態を保持します。発行時に監査を残し、再発行時は古い許可を失効させます。

2人目以降は、本人の登録完了時に状態行と該当する登録待ちの行をロックし、期限、発行者の現在の登録と権限、対象と世代、重複の有無を再確認します。パスキーの保存、リンクの消費、承認済みの権限付与と監査を同じトランザクションで確定します。同時に使えるのは1件だけです。監査に失敗した場合はすべて取り消します。初回登録や緊急復旧の許可を通常の追加には使えません。

登録を変更する処理は、同じトランザクションで状態行を先にロックし、実行者の権限、対象の管理者IDと本人確認の状態、操作ID、期待版、変更後のシステム管理者数を再確認します。最後の1人を失う変更は拒否します。初回は未初期化かつ登録が空の場合に限ります。成功時だけ登録・状態・履歴をまとめて確定し、履歴を書けなければすべて取り消します。同じ操作IDを同じ本人・内容で再送した場合は現在の権限を確認して既存の結果を返し、異なる内容は拒否します。

管理操作を確定する前に登録と復元世代を再確認します。管理者登録の行をロックし、解除が先に確定した場合は処理を拒否します。復元直後は古い登録を無効とし、運用責任者が対象を再確認して復旧します。以前の登録を一括で有効にしません。復旧対象者に古い登録があれば置き換え、最後の1人を判定するときは有効な登録だけを数えます。管理者の変更履歴はシステム管理者専用です。プロジェクトIDが必須の `audit_events` には問い合わせの閲覧・移動を記録し、権限変更は混ぜません。問い合わせIDで記録を絞り、移動時には移動元と移動先の提案番号を残します。

## データ整合性と排他制御

データベースはキーの一意性と親子関係を保証します。依存関係の循環や変更対象の重なりなど、複数の行や現在の状態を照合する条件は、Control Planeが確定前に検査します。

| 対象 | データベースで保証すること | 処理側で照合すること |
| --- | --- | --- |
| [契約と計画](#依頼からチケットまでの版管理) | 契約ごとの版番号、依頼ごとの計画改訂番号を一意にする。 | 計画が承認済みの契約版を参照し、依存関係に循環がない。 |
| [受領と予約](#受領を確定するトランザクション) | 同じチケットに有効な受領が重複しない。 | 受領者、実行先、対象リポジトリ、パスの包含関係と未解決の競合が整合する。 |
| [指示と結果](#実行指示と結果の突き合わせ) | 指示と結果を識別するキーを重複させない。 | 実行、接続、内容の照合値、復元世代が一致する。 |
| [検証と統合](#検証結果とマップの整合性) | 検証記録のID項目の必須条件と形式を検査。外部キーで存在を保証するのはプロジェクトだけ。 | 実行・契約版・影響範囲の版が実在し、同じプロジェクトに属する。検証した変更と実際の変更が一致し、反映先の版が現行である。 |

### 第2リリースで守る条件

同じ改善提案から生まれる依頼は最大1件です。採用を確定した管理者とその依頼を対応付けます。顧客からの報告は、同じ報告に対する取消しと受付のいずれか一方だけを確定します。これらは論理上の一意性で、照合したSQLには専用の表がありません。

**参照** [改善提案](#論理er図-顧客プロジェクトの改善提案) ｜ [報告とお問い合わせ](#論理er図-報告とお問い合わせ) ｜ [操作結果](./tables.md#operation_results)

### 依頼からチケットまでの版管理

契約の条件が変わると新しい版を作ります。過去の実行は当時の承認版で検証できます。

| 保存先 | 主な列 | 更新と参照の規則 |
| --- | --- | --- |
| `requests` | request_id、requester_user_id、status、version | 依頼者と現在の状態を保持。会話は `conversation_messages` に分けて本人の閲覧範囲を守る |
| `contract_roots` | contract_root_id、request_id | 同じプロジェクトの同一依頼につき契約の起点は最大1件 |
| `contract_versions` | contract_version_id、version_number、scope、content_digest | 契約ごとに版番号を一意にする。承認済みの版を上書きしない |
| `approvals` | contract_version_id、requester_user_id、decision | 同じ版に対する承認済みの行は最大1件。承認した人物と版を記録 |
| `task_plans` | request_id、approved_contract_version_id、revision_number | 承認版を参照。計画の改訂番号は依頼内で一意 |
| `tasks` | task_id、task_plan_id、assignee_user_id、display_state、internal_stage | 未割当の担当者はNULL。状態と内部工程を分け、待機中だけ waiting_info に理由と解除条件を保存 |
| `task_dependencies` | project_id、task_id、depends_on_task_id | 待つ側から先行側を参照。重複を主キーで防ぎ、循環の有無を業務処理で確認 |

#### 第2リリースの優先度

チケットの初期値は「中」です。「高・中・低」の現在値だけを保存し、優先度の変更履歴、最終変更者、変更日時は記録しません。照合版の `tasks` に優先度の列はありません。

#### 再調査時の依存関係

調査が中止されても実装チケットと調査履歴を残します。同じ契約で再調査するときは、新しい調査と元の実装の依存関係を記録します。調査の完了と実装への結果反映は別々に判定します。

**参照** [優先度](../../requirements/17-second-release.md#次に着手するチケットの提案) ｜ [依頼と計画](../../requirements/03-request-contract.md) ｜ [依存関係](../../requirements/06-task-assignment.md#93-依存関係と担当方針) ｜ [AC-01](../../requirements/12-acceptance-scenarios.md#ac-01-requestの非公開と公開) ｜ [AC-07](../../requirements/12-acceptance-scenarios.md#ac-07-依存待ちと別task) ｜ [AC-16](../../requirements/12-acceptance-scenarios.md#ac-16-explore-taskの正常終了)

### 担当変更の結果の確定

担当変更の操作記録は、本人、対象、復元世代、操作ID、入力の照合値と確定結果を対応付けます。認証情報や要求本文は保存しません。変更と照会を同じ排他範囲で扱い、変更の成功記録は担当変更と同じトランザクションで確定します。照会が先なら、同じ版の未保存、または変更前の版をすでに過ぎた失効を記録します。その確定後は同じ操作IDの変更を実行しません。競合や確定時の通信断などで判断できない場合は結果不明のまま再照会します。過去の記録を別の利用者や復元世代で再利用しません。

再ログイン後の照会では、同じ復元世代の同じ本人に属する認証セッションと操作記録の照合値を突き合わせます。該当する旧認証の期限切れまたは失効と、操作IDの一意制約により遅延書き込みを拒否できることを同じトランザクションで確認します。該当するセッションが見つからない場合や有効性が不明な場合は保留を維持します。既存の操作記録を新しい認証に付け替えず、[保留解除の通知](../api/README.md#担当変更の結果照会)には元の結果や認証情報を含めません。

操作記録は `task_assignment_operations` に保存します。通常の削除ではTaskの外部キーに従い、バックアップの復元では制約を適用する前に削除済みProjectの行を除きます。追加移行前の世代ではこの表は不要です。移行履歴と表の有無が一致しない場合や、削除に失敗した場合は復元を中断します。

### 受領を確定するトランザクション

未割当からの受領と本人の担当の受領には同じ処理を使います。指定したRunner IDを照合し、必要な自己割当、受領、実行先と予約をまとめて確定します。失敗時はこの操作による変更を残しません。他の人への割当と解除だけでは、新しい受領を作りません。

| 保存先 | 有効な行の制限 | 確認する値 |
| --- | --- | --- |
| `claims` | 同じプロジェクトとチケットで解放前は最大1件 | 担当者、Runner、復元世代、解放時刻 |
| `leases` | 未解放の行はチケットごとに最大1件。HELDの行はRunnerごとに最大1件 | 受領ID、Runnerとセッションの組、更新時刻、有効期限 |
| `executions` | 同じチケットのSTARTINGとRUNNINGは合計で最大1件 | 受領内で試行番号を一意にし、契約版と接続先を記録 |
| `change_reservations` | 保持中または確認中の同一書込範囲を重複させない | リポジトリ、読取か書込か、範囲、基準コミット |

複合外部キーで各レコードの所属先を制限し、処理側で受領とチケットの対応を照合します。競合の判定には対象範囲、競合相手、判断の根拠と解除条件を関連付けます。

パスの完全一致に加え、書き込みが関係する場合は対象リポジトリをロックし、ディレクトリと配下のファイルの重なりも調べます。実行枠を解放した後も、未確認のGit操作が残る場合は変更範囲を予約したままにします。

**参照** [受領のシーケンス](../sequence/README.md#受領と実行指示) ｜ [競合判定](../../requirements/07-conflict-and-gates.md#107-conflict-engineの境界) ｜ [AC-03](../../requirements/12-acceptance-scenarios.md#ac-03-二重受領の防止) ｜ [AC-15](../../requirements/12-acceptance-scenarios.md#ac-15-conflict-engineの判定境界) ｜ [AC-23](../../requirements/12-acceptance-scenarios.md#ac-23-project-repository所有と公平な負荷境界)

### 実行指示と結果の突き合わせ

同じチケットを再開するたびに実行IDを新しくします。古い実行の結果を現在の実行に適用しないよう、保存した指示と現在の実行の両方を照合します。 保存結果が不明な場合は、再送前に元の操作と保存済みの実行を照合します。

| 記録 | 対応を取るキー | 参照する場面 |
| --- | --- | --- |
| `runner_sessions` | runner_id と runner_session_id | 接続したRunnerと復元世代が現在のものかを確認 |
| `command_outbox` | プロジェクト内の operation_id、実行内の sequence | 送信前に指示を記録。送達確認を失っても同じ操作を識別 |
| `operation_results` | project_id、command_id、result_sequence | 保存済みの結果を照合。同じ操作IDで内容の照合値が異なれば拒否 |
| `execution_events` | execution_id、event_sequence | 実行中の出来事と発生時刻、受信時刻を追跡 |
| `checkpoint_metadata` | execution_id、runner_session_id、checkpoint_digest | 再接続時に端末の記録、作業ツリー、Gitの状態と照合 |
| `human_gates` と `human_gate_decisions` | human_gate_id と判断の連番 | 差し戻し、引き継ぎ、再提出の順序と判断者を追跡 |

#### 復元前の結果を受け取った場合

`restore_generations` で有効な世代と、セッション、実行、結果の世代を照合します。復元前の履歴がDBに残っていても、現世代の実行を進める根拠には使いません。接続のやり直しだけで復元世代を進めることもありません。

**参照** [再接続の流れ](../sequence/README.md#通信断からの再開) ｜ [通信の識別子](../../decisions/0004-correlation-transport-contract.md) ｜ [AC-08](../../requirements/12-acceptance-scenarios.md#ac-08-runner切断) ｜ [AC-17](../../requirements/12-acceptance-scenarios.md#ac-17-backup復元後の旧実行拒否) ｜ [AC-37](../../requirements/12-acceptance-scenarios.md#ac-37-git操作の再送と監査)

### 実行履歴と判断の対応

第2リリースでは、同じチケットの中で実行の試行、修正の回数、担当者による判断を区別します。次の表は記録する情報の単位を示します。照合版の物理テーブルとの対応が未確定のものも含みます。

| 情報 | 対応先と整合条件 |
| --- | --- |
| 修正履歴 | 初回実装と各回の修正を分け、修正内容、未達・未確認の項目、検証・評価の結果を関連付ける。実行の試行番号を修正回数に流用しない。 |
| 条件別の判定 | 同じプロジェクト、チケット、実行、評価結果IDの中で、契約版と条件IDの組または評価観点を一意にする。対象の内容識別子、判定、理由、根拠の参照、不足する根拠と次の確認方法を保存する。 |
| 判定の正誤 | 元の判定に独立した検証結果のID、確認した達成状況と確認日時を関連付ける。訂正・失効は履歴に追記し、集計時点の有効な根拠を使う。元の判定は変更しない。 |
| 再指示 | 担当者の明示的な実行指示を起点に、直後の修正を1回目として最大3回を区別。同じ指示の再送、質問や訂正だけでは新しい起点を作らない。 |
| 追加範囲 | 現状と変更理由、リポジトリごとの対象とパス、修正案を記したコメントを判断記録に対応付ける。承認と変更予約は別々に記録する。 |
| 再承認 | 停止した実行、再承認された契約版、見直し後の計画、再開後の実行を関連付ける。同じ停止から再開した実行は最大1件。 |
| 既読位置 | 担当者とチケットの組ごとに、確認した通知の範囲を保持。古い既読の記録で新しい通知を既読にしない。判断の履歴と分ける。 |
| 工程ごとの結果 | 分析用にはチケット種別、工程、利用したAI、実際のモデル、適用した全専門性と結果を対応付ける。担当者の個人情報は含めない。 |

**参照** [工程と状態の履歴](#物理er図-工程と状態の履歴) ｜ [人の判断](#物理er図-人の判断と回答履歴) ｜ [修正の記録](../../requirements/17-second-release.md#受領したtask内で開発を継続する) ｜ [通知と既読](../../requirements/09-interface-and-artifacts.md#144-担当者への通知と既読)

### 検証結果とマップの整合性

実行時の契約版と検証した変更を結び付け、完了後にマップの版が進んでも当時の検証対象を特定できるようにします。

| 記録 | 保存・照合する条件 |
| --- | --- |
| 検証記録 | `verification_snapshots` に実行、契約版、基準コミット、内容の識別子、検証・評価結果と影響範囲の版を関連付ける。変更後は今回の結果で新しい記録を作る。 |
| 個別の検査 | 実行、リポジトリ、検証結果IDと検査IDで識別。検査の定義、入力・依存先、環境の照合値を保持する。再利用時は同じ実行で実際に合格した検査を直接参照し、変更の影響を受けない理由を残す。 |
| 統合結果 | チケットとリポジトリごとにPRの提出先、選択の版、検証記録と取り込み結果を対応付ける。以前の版では完了にしない。監査記録の保存に失敗しても成立済みの結果を取り消さず、架空の監査IDを記録しない。 |
| 構成マップ | `map_versions` に版と基準コミットを記録。版ごとの要素、親子関係、呼び出し関係を区別し、過去の版を上書きしない。 |
| 解析結果 | リポジトリごとに基準版、解析の識別子、進捗、下書き、確定版を区別。解決できた参照と未解決の参照を言語ごとに記録する。 |
| 増分更新 | 適用直前に基準となる版を照合する。改名前後の同一性が確かならIDを維持し、判定できなければ現行版を保つ。 |

一括再解析でも確定の単位はリポジトリです。他のリポジトリの失敗で確定済みの版を取り消しません。統合・完了した変更は、マップに未反映でも後続の競合対象から外します。

**参照** [検証記録](./tables.md#verification_snapshots) ｜ [マップの版](./tables.md#map_versions) ｜ [統合と更新](../../requirements/17-second-release.md#実装taskの完了と構成マップの更新) ｜ [保存失敗](../../requirements/17-second-release.md#git操作の監査とdb保存失敗の通知)

## データの保持と削除

削除の起算点はデータの種類によって異なります。保存期限が決まっているものと、参照や履歴のために保持するものを分けます。

| 対象 | 起算点と保持条件 |
| --- | --- |
| 招待と確認コード | 招待は7日間、確認コードは発行から10分間有効。再発行で以前の未処理分を失効させる。有効期限とレコードの削除期限は別に扱う。 |
| 未選択の依頼候補 | 未選択分は保存から30日後に削除する。別の相談を始めたら、元の依頼と下書きのID・版に新しい依頼を一意に対応付ける。承認済みの契約とその版は残す。 |
| 根拠と添付 | `evidence` と `artifact_metadata` に要約、内容の照合値、公開範囲、検査結果と状態を記録。添付本体は成果物領域に置き、メタデータと監査記録はプロジェクトの存続中、自動削除しない。 |
| 添付の削除 | 関連作業の終了と有効参照の消滅のうち遅い方が起点。60日目に削除予定とし、参照が戻れば解除。90日目に再確認して削除する。失敗時は本体を残し翌日に再試行。 |
| 版と実行履歴 | 実行が参照した契約、計画、端末と検証の記録を維持。再開や端末の置き換えで参照先を書き換えない。 |

### 保存しない情報

構成マップからファイルを閲覧しても、ファイル本文、クリック履歴、GitHub上の閲覧結果は保存しません。どの階層でも `.env` と `.env.*` はマップに登録しません。

**参照** [依頼候補](../../requirements/17-second-release.md#markdownからの依頼作成) ｜ [成果物](../../requirements/09-interface-and-artifacts.md#163-artifactの内容) ｜ [ファイルの閲覧](../../requirements/17-second-release.md#構成マップからファイルを読む) ｜ [削除と復元](#プロジェクトの削除と復元)

### プロジェクトの削除と復元

DB内の `backup_project_deletions` には、プロジェクトの削除時にIDを記録します。保存したDBだけでは、その後の削除を判別できません。

| 状態 | データベースと削除台帳の扱い |
| --- | --- |
| 削除条件を満たさない | 実行中の作業、使用権、変更予約、未完了のGit操作が残る場合、プロジェクトの状態を変更しない。 |
| 削除保留 | 条件を満たした後に台帳への記録を確認できず、DBに対象が残る場合は理由と保留状態を保持。参加者が開き直しても状態と理由を取得できる。再試行では現在の状態と削除条件を再照合する。 |
| DBから削除済み | 台帳への記録と、DBに対象がないことの両方を確認するまで削除完了を確定しない。 |
| 復元 | 元環境の書き込みを止め、復元時にS3の現行台帳を再照合。保存後に削除された分も含め、削除済みプロジェクトのデータ、添付、収集待ちの報告を除外する。復元前の接続や結果は現世代に転用しない。 |

### 受付済みのお問い合わせ

[報告の収集](#報告とお問い合わせの物理設計案)では再試行のたびに削除状態を照合し、削除保留中は問い合わせ・受付・通知を作りません。削除が先に確定した場合、収集待ちの報告は元提案とともに削除します。

受付が先なら、報告元のDB削除と同じトランザクションで受付行から問い合わせを特定し、名称を「削除済みのProject」に置換します。その後、顧客側の通知・操作記録・受付行・報告行を元提案より先に削除します。開発側の3項目、紐付け、本体提案、閲覧監査には削除を連鎖させません。

復元時は公開前に最新の削除台帳を照合し、取得不能・削除未確定なら復元を止めます。保存後の削除も含め、バックアップ内の受付行で同じ置換を行ってから削除済みの顧客側データを除外します。収集待ちから問い合わせを再生成しません。復元世代の更新時に旧世代の未完了の確認要求を失効させ、旧セッションの結果を拒否します。存続するプロジェクトの収集を別途保留する案は[未決](../api/README.md#報告に関する未決事項)です。

**参照** [削除と復元の物理ER図](#物理er図-プロジェクトの削除と復元) ｜ [バックアップ世代](./tables.md#backup_generations) ｜ [削除記録](./tables.md#backup_project_deletions) ｜ [削除保留](../../requirements/02-project-access.md#48-projectの削除保留) ｜ [復元](../../requirements/10-deployment-and-quality.md#189-定期バックアップと復元)

---

[別冊 テーブル定義書](./tables.md) ｜ [詳細設計の目次](../README.md) ｜ [API設計書](../api/README.md)
