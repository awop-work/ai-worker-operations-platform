# 03 API設計書

**第2リリース** ｜ [詳細設計の目次](../README.md) ｜ [HTML版](./awop-api-design-release-2.html) ｜ [PDF版](./awop-api-design-release-2.pdf)

[機能別の入出力](#機能別の入出力) ｜ [エラーと再送の判断](#エラーと再送の判断)

## Protocolと認証の境界

Protocolは、Web、Control Plane、Local Runnerが参照する通信契約です。各アプリケーションはOpenAPIとJSON Schemaで入出力を検査します。稼働中の通信はControl Planeが受け付けます。

![共通定義とブラウザ用、Runner用の契約を各アプリケーションが参照し、WebとLocal Runnerが別々にControl Planeと通信する。](../diagrams/api-boundaries.svg)

| 入口 | 本人の確認 | 操作の確認 |
| --- | --- | --- |
| ブラウザ | セッションCookieで利用者を特定 | 更新時は操作ごとのOriginとCSRFの条件を検査。所属、役割、対象を照合 |
| Runnerの登録 | 本人がWebで発行した一度限りのコードを使用 | 有効期限は10分。登録先のサーバーと本人の対応を確認 |
| 登録後のRunner | Runner専用の認証情報を使用 | 現在のセッション、復元世代、対象のプロジェクトと実行権限を確認 |

### 照合した版

ブラウザ用とRunner用のAPIは個別に版を管理します。今回照合した [awop-protocol](https://github.com/awop-work/awop-protocol) の版は `c0fc610e8a` です。ブラウザ用67操作とRunner用31操作のうち、登録コードの発行が両方に載るため、付録は重複を除く97操作です。

**参照** [操作別API一覧](./operations.md) ｜ [Protocolの責務](../architecture/system-architecture.md#awop-protocol) ｜ [ADR 0008のバージョン管理方針](../../decisions/0008-decoupled-application-and-repository-boundaries.md#protocol-version境界) ｜ [認証と権限](../../requirements/02-project-access.md) ｜ [AC-36](../../requirements/12-acceptance-scenarios.md#ac-36-配布とセッションの失効)

## 依頼と承認の操作

表のパスは `/api/projects/{projectId}/` からの相対表記です。URLに含めるプロジェクトと各IDの対応をサーバーで照合し、依頼者だけが見られる会話を他の参加者に返しません。

| 操作 | メソッドとパス | 成功時に画面が使う情報 |
| --- | --- | --- |
| 依頼を作成 | POST `requests` | 201。依頼ID、依頼者、現在の版と状態 |
| 会話を表示・送信 | GET / POST `requests/{requestId}/conversation` | 取得は200。送信は200または201。最新の会話を表示 |
| 契約を承認 | POST `requests/{requestId}/approval` | 200。更新後の依頼と承認記録 |
| 計画を確認 | GET `requests/{requestId}/plan` | 200。計画と、確認操作を許可するかを表す `canReviewPlan` |
| 判断を返す | POST `human-gates/{humanGateId}` | 200。対象の判断待ちの記録と処理結果 |
| コメントを追加 | POST `tasks/{taskId}/comments` | 201。保存したコメントを表示。承認や修正の指示は専用の操作で行う |
| 統合を確認 | GET / POST `tasks/{taskId}/integration-confirmation` | 200。確認対象の取得と、確認の確定を分ける |

### 表示した版を承認する

`approveProjectRequestContract` には、依頼の `expectedVersion` と承認する `contractVersionId` を送ります。Origin、CSRF用Cookieと `X-CSRF-Token` が必要です。`Idempotency-Key` はこの操作では任意です。409のときは内容を取り直し、変更後の版を本人が確認します。

**参照** [内部APIの要件](../../requirements/09-interface-and-artifacts.md#151-内部api) ｜ [相談と契約の承認](../ui/README.md#相談と契約の承認) ｜ [AC-01](../../requirements/12-acceptance-scenarios.md#ac-01-requestの非公開と公開) ｜ [AC-22](../../requirements/12-acceptance-scenarios.md#ac-22-human-gateの差し戻し)

## 担当変更と受領

第2リリースのWebでは、担当を決める操作と本人が実行を始める操作でAPIを分けます。

| 操作 | Webから送る情報 | 確定する内容 |
| --- | --- | --- |
| 担当者変更API | 対象の版と他の人のID。解除は null。Runner IDは送らない | 割当または解除。相手の作業は開始しない |
| 受領専用API | 対象の版と実行先のRunner ID。本人はセッションで特定 | 必要な自己割当、受領、実行先を同時に確定 |

### 照合版の担当者変更API

| 項目 | 形式 | 読み方 |
| --- | --- | --- |
| `expectedVersion` | 整数（0〜9,007,199,254,740,991） | 画面で確認した割当の版。古くなったら再取得 |
| `assigneeUserId` | 半角英数字、ハイフン、下線の1〜512文字、または null | 担当者のID。解除の指定は null |
| `canReceiveSelf` と `disabledReason` | 可否と制限理由 | 本人が引き受けられるかを表示。実行時にも再判定 |
| `assignee` と `receipt` | 各々が null を許容 | 担当者の指定と実行の受領は別々に確認。受領結果の状態と実行IDを照合 |

照合版の `/api/projects/{projectId}/tasks/{taskId}/assignment` はGETで割当を読み、POSTで担当変更と本人の受領を扱います。例は `{"expectedVersion":7,"assigneeUserId":"user-A"}` です。

受領結果の `ACCEPTED` は新規受領、`DUPLICATE` は確定済みの実行です。409の `TASK_ASSIGNMENT_RECEIPT_REJECTED` では理由と再試行時刻を確認し、最新状態を取得します。

### 受領専用APIの範囲

照合版の `TaskAssignmentChange` は表の先頭2項目だけを受け付けます。Runner IDは受領専用APIで扱います。受領専用APIのパスと形式は照合版の97操作に含まれません。

**参照** [受領処理と通信の契約](../../basic-design/05-data-and-interfaces.md#受領処理と通信の契約) ｜ [受領の確定](../database/README.md#受領を確定するトランザクション) ｜ [AC-03](../../requirements/12-acceptance-scenarios.md#ac-03-二重受領の防止) ｜ [AC-06](../../requirements/12-acceptance-scenarios.md#ac-06-taskの明示担当と受領権限) ｜ [AC-25](../../requirements/12-acceptance-scenarios.md#ac-25-候補の順序と実行先)

## Runnerの接続と実行指示

表は `/api/runner/v1/` 配下のPOSTです。本人のLocal Runnerがチケットを受領する操作と、受領済みの実行に対する指示の取得は別の操作です。

| パス | 送る内容・目的 | 成功時の扱い |
| --- | --- | --- |
| `pairing-codes` | Webから本人用の登録コードを要求（照合版） | 201。登録にだけ使用。パスの接頭辞だけで認証方式を決めない |
| `session/connect` | 接続先、Runner、セッション、復元世代、対応するスキーマの版 | 200。選択された `schemaVersion` と接続情報を照合 |
| `tasks/read` | 本人とRunnerの対応、操作、プロジェクト、接続情報 | 200。照会結果を表示。照会だけでは受領しない |
| `tasks/claim` | 受領または再開の要求。対象チケットと本人の権限を照合 | 200。応答の種類を確認。HTTPの成功だけで開始扱いにしない |
| `commands/claim` | 版、Runner、セッション、復元世代を指定して指示を取得 | 200。EMPTYは指示なし、PAUSEDは停止中、CLAIMEDは指示を取得 |
| `tasks/lease-check` | 実行、指示、操作、内容の照合値を指定して使用権を確認 | 200。要求IDと有効な残り時間を返す。使用権の更新や指示の消費は行わない |
| `messages` | 指示に対応する実行メッセージを送信 | 204。応答本文なし。受信の成功だけでチケットは完了しない |

### 実行の境界

Local Runnerが本人の指示と作業環境を確認し、実行します。非公開リポジトリのソースコードとGit認証情報は端末で管理し、差分全体や実行ログの原文は自動送信しません。

**参照** [Runnerの認証とメッセージの認可](../../requirements/05-local-runner.md#86-runner-credentialとmessage認可) ｜ [送信フロー](../../requirements/09-interface-and-artifacts.md#artifact送信フロー) ｜ [AC-08](../../requirements/12-acceptance-scenarios.md#ac-08-runner切断) ｜ [AC-10](../../requirements/12-acceptance-scenarios.md#ac-10-private-repository) ｜ [AC-27](../../requirements/12-acceptance-scenarios.md#ac-27-専門性と実行権限)

## エラーと再送の判断

DBの一時的な利用不能、保存失敗、保存結果が不明な場合を安定したエラーコードで区別します。担当変更と受領には[共通契約](../../implementation-tasks/17-phase-2/tickets/AWOP-17-01-C1.md)（`awop-protocol` の `7642fd65b`）のHTTPステータスとコードを使います。 内部情報や秘密値は返しません。

| HTTP | 判定条件・コード | 呼び出し側の動作 |
| --- | --- | --- |
| 400・422 | 形式や入力条件 | 該当項目を示し、修正後に再確認 |
| 401・403 | 認証、権限、CSRF | 必要な認証や権限を得るまで更新しない |
| 404 | 対象なし・閲覧不可 | 他のプロジェクトの存在を明かさない |
| 409 | 版の不一致、競合、実行の失効 | 最新の状態を照合。旧版で再送しない |
| 503 | `DB_TEMPORARILY_UNAVAILABLE` | 一時的に利用不可。未保存を確認し、復旧後に再試行を判断 |
| 500 | `DB_WRITE_FAILED` | その他の保存失敗が確定。保存できなかったことを伝える |
| 500 | `DB_WRITE_OUTCOME_UNKNOWN` | 保存結果が不明。確認できるまで再送しない |
| 応答なし | 保存結果、外部操作の成否 | 状態を再取得。結果不明のGit操作は止める |

受領の応答が届かなかった場合、[Web](../../implementation-tasks/17-phase-2/tickets/AWOP-17-01-C3.md)は担当者の取得先 `GET /api/projects/{projectId}/tasks/{taskId}/assignment` に変更前の `receiptVersion` を付けます。[Runner](../../implementation-tasks/17-phase-2/tickets/AWOP-17-01-C4.md)は再接続後に `POST /api/runner/v1/tasks/read?receipt=1` で元の `RECEIVE` 要求を照会します。どちらの照会も新しい割当や実行を作りません。

[サーバー](../../implementation-tasks/17-phase-2/tickets/AWOP-17-01-C2.md)は現在の権限と保存済みの受領を照合します。確認できた場合だけ元の実行を使います。記録が見つからないだけでは未保存と判断せず、同じ要求を自動で再送しません。失効した認証や異なる復元世代による照会は拒否します。

固定契約 `7642fd65b` に従い、操作IDは文字列のJSON表現、対象は `[projectId, taskId, executionId, repositoryId]` のJSON表現をそれぞれSHA-256で照合します。該当しないIDにはnullを使います。受領では実際の指示に記録した操作ID・実行・対象と正規化済み入力の照合値を使います。

### 担当変更の結果照会

担当変更と解除では、Webが送信前に操作ごとに小文字のUUID v4を作り、本人・プロジェクト・Task・変更前の版・変更先と対応付けて保持します。既存の `POST /api/projects/{projectId}/tasks/{taskId}/assignment` で `expectedVersion` と `assigneeUserId`（解除はnull）に `operationId` を加えます。従来の2項目の要求と本人による受領は従来の経路を使います。

応答が届かなかったら、同じPOSTに元の版と変更先を指定し、`operationId` の代わりに `resolveOperationId` を送ります。両IDの併記、不正な入力や本人の受領への転用は拒否します。照会では担当・受領を変更しません。現在の認証、CSRF、権限、対象、復元世代と元の入力を照合します。

同じ認証セッションで結果を確定できると、現在の担当者情報に `assignmentResolution` を追加します。中身は `operationId`、`expectedVersion`、`assigneeUserId`、`outcome` です。結果は保存済みの `SAVED`、未保存を確定した `NOT_SAVED`、版が進んで元の操作が適用できない `EXPIRED` です。未保存・失効を返す前に、同じIDで遅れて届いた書き込みを拒否できる状態にします。照会を繰り返しても判定を変えません。

同じ本人が再ログインした場合、旧セッションの記録から前の操作の成否は返しません。現在の権限と本人、対象、復元世代、操作ID、元の入力を照合し、[旧認証の失効と遅延変更の拒否](../database/README.md)を確認できた場合に限り、現在の担当者情報に `assignmentSessionClosed` を付けます。通知の項目は元の `operationId`、`expectedVersion`、`assigneeUserId`（解除はnull）だけです。`assignmentResolution` と同時に返しません。

Webは保留中の操作と通知が一致したら「前回の変更結果は確認できません。現在の担当者を表示しています」と案内し、利用者の次の操作を待ちます。旧認証が有効な場合や失効を確認できない場合は通知を返しません。409や現在の担当者の一致だけでは保留を解除しません。

Webは本人、対象、版、変更先、操作IDと手元の保留記録がすべて一致したときだけ記録を解除します。未保存・失効なら現在の担当者を表示し、利用者の次の操作を待ちます。照会の失敗や応答不一致では保留し、変更要求を自動再送しません。本人の受領は従来の照会を使い、記録がないことだけでは未保存と判定しません。

### 外部への書き込み

ブランチ、コミット、PRを照合します。Git操作が成功し監査記録だけが失敗したら、成功結果を残し監査の未記録を示します。Pushは繰り返しません。

照合版の `operateProjectTaskFinalizer` の入力は `operation` と `expectedVersion` です。進捗表示と移行方法はこの定義に含まれません。

**参照** [保存失敗の判別](../../requirements/09-interface-and-artifacts.md#165-git操作の監査と保存失敗) ｜ [再送とエラー](../../basic-design/05-data-and-interfaces.md#再送とエラー) ｜ [監査対象](../../requirements/09-interface-and-artifacts.md#164-監査対象) ｜ [外部向けAPI](../../requirements/09-interface-and-artifacts.md#152-外部向けapi) ｜ [GitHub連携](../../requirements/09-interface-and-artifacts.md#153-githubとrepository) ｜ [AC-37](../../requirements/12-acceptance-scenarios.md#ac-37-git操作の再送と監査) ｜ [目次](../../README.md#ドキュメント一覧)

## 機能別の入出力

操作の目的から、誰が何を指定し、結果をどう判断するかを引けます。パスやパラメーター名を調べる場合は、Protocolの照合版から整理した付録Bを参照してください。

| 対象 | 主な画面 |
| --- | --- |
| [ログインと参加](#操作設計-ログインと参加) | [UI-01](../ui/README.md#ui-01-ログインと招待の受諾)・[UI-02](../ui/README.md#ui-02-本人メニューと参加先の切り替え)・[UI-17](../ui/README.md#ui-17-プロジェクトの参加者と役割) |
| [参加者とリポジトリの管理](#操作設計-参加者とリポジトリの管理) | [UI-17](../ui/README.md#ui-17-プロジェクトの参加者と役割)・[UI-18](../ui/README.md#ui-18-リポジトリの連携と自動操作) |
| [Runnerの登録と入れ替え](#操作設計-runnerの登録と入れ替え) | [UI-15](../ui/README.md#ui-15-本人のrunnerと登録)・[UI-16](../ui/README.md#ui-16-開発コンテナの登録と置き換え) |
| [依頼候補の保存と承認](#操作設計-依頼候補の保存と承認) | [UI-03](../ui/README.md#ui-03-概要と本人の担当)・[UI-04](../ui/README.md#ui-04-自分の依頼と下書き)・[UI-05](../ui/README.md#ui-05-markdownの取り込みと契約の確認) |
| [調査と実装の依存関係](#操作設計-調査と実装の依存関係) | [UI-06](../ui/README.md#ui-06-初期計画と調査の反映)・[UI-09](../ui/README.md#ui-09-チケット詳細と関係図) |
| [受領候補と実行先](#操作設計-受領候補と実行先) | [UI-07](../ui/README.md#ui-07-チケットボードと優先度)・[UI-08](../ui/README.md#ui-08-実行先の選択と受領) |
| [競合と待機の解除](#操作設計-競合と待機の解除) | [UI-07](../ui/README.md#ui-07-チケットボードと優先度)・[UI-09](../ui/README.md#ui-09-チケット詳細と関係図)・[UI-11](../ui/README.md#ui-11-承認の受信箱と判断) |
| [修正の履歴と再指示](#操作設計-修正の履歴と再指示) | [UI-10](../ui/README.md#ui-10-コメントと追加範囲の承認)・[UI-11](../ui/README.md#ui-11-承認の受信箱と判断)・[UI-12](../ui/README.md#ui-12-自動修正の上限と再指示)・[UI-26](../ui/README.md#ui-26-契約の再承認と計画の見直し) |
| [通知の既読と再承認](#操作設計-通知の既読と再承認) | [UI-26](../ui/README.md#ui-26-契約の再承認と計画の見直し)・[UI-27](../ui/README.md#ui-27-未読の表示とチケットを開く操作) |
| [検証、統合と中止の確定](#操作設計-検証統合と中止の確定) | [UI-13](../ui/README.md#ui-13-成果物と検証結果の確認)・[UI-14](../ui/README.md#ui-14-中止処理と変更の扱い) |
| [構成マップの解析と更新](#操作設計-構成マップの解析と更新) | [UI-19](../ui/README.md#ui-19-初回解析と一括再解析)・[UI-20](../ui/README.md#ui-20-構成マップとコードグラフ) |
| [手戻りの解析と改善提案](#操作設計-手戻りの解析と改善提案) | [UI-21](../ui/README.md#ui-21-過去の作業の改善解析)・[UI-22](../ui/README.md#ui-22-改善提案の採用と見送り) |
| [報告の確定とお問い合わせ](#操作設計-報告の確定とお問い合わせ) | [UI-23](../ui/README.md#ui-23-awopへの報告と取消し)・[UI-24](../ui/README.md#ui-24-お問い合わせと本体の改善) |
| [削除保留と復元対象](#操作設計-削除保留と復元対象) | [UI-25](../ui/README.md#ui-25-プロジェクト削除の確認と保留) |

**参照** [付録B 操作別API一覧](./operations.md) ｜ [Protocolと認証の境界](#protocolと認証の境界)

## 操作設計 ログインと参加

ブラウザでのログインと既存プロジェクトへの参加は別の操作です。招待に応じるときはログイン後にメールの所有を確認します。

この例で再開すると、AとBの両方に新しい開始命令が届きます。Runnerは、それぞれの命令が同じ再指示に基づくことを、Bの安全停止、承認、担当者と受領記録から確かめます。先に合格したAは前の実行の合格記録を照合し、新しい実行で検証番号1、修正番号0から始めます。Bは検証番号2、修正番号1から始めます。どちらを先に開始しても、チケット全体で使う修正は1回です。

前の実行で得た合格結果は提出に使えません。両方の検証と評価をやり直し、各提出先で新しい結果を確認します。

| 操作 | 入力と前提条件 | 応答と失敗時の扱い |
| --- | --- | --- |
| ログイン | GitHubで本人を確認。認証開始時の情報と戻りを照合する。 | 本人のセッションを確立。戻りを確認できないときは参加操作を進めない。 |
| 招待の確認 | 招待先へ送ったコードと対象の招待を照合。 | 現在の発行者権限、未処理、期限、コードを再確認。成立後に参加先を返す。 |
| 参加先の切替 | 本人が選んだプロジェクトについて、現在の所属を確認。 | 本人の情報を再取得。別のプロジェクトの古い応答を適用しない。 |
| 連携の再認可 | GitHub側の期限切れでは更新を試す。失敗時は本人の再認可を案内。 | AWOPへのログインは維持。別の数値IDによる連携や失効後の更新を拒否する。 |

GitHub側の再認可が必要でも、既存の構成マップからファイルを開く操作にこの認証情報を付けません。

### 照合したProtocolとの対応

関連する操作は[startGithubAuth](./operations.md#startgithubauth)、[acceptInvite](./operations.md#acceptinvite)、[logout](./operations.md#logout)。操作ごとの定義は付録Bで確認できます。

**参照** [UI-01](../ui/README.md#ui-01-ログインと招待の受諾)・[UI-02](../ui/README.md#ui-02-本人メニューと参加先の切り替え)・[UI-17](../ui/README.md#ui-17-プロジェクトの参加者と役割) ｜ [招待と確認コード](../database/README.md#物理er図-招待と確認コード) ｜ [招待の確認と参加](../sequence/README.md#招待の確認と参加) ｜ [認証と参加](../../requirements/02-project-access.md#42-認証と参加) ｜ [AC-20](../../requirements/12-acceptance-scenarios.md#ac-20-メール招待) ｜ [AC-31](../../requirements/12-acceptance-scenarios.md#ac-31-github-appと本人の権限) ｜ [AC-36](../../requirements/12-acceptance-scenarios.md#ac-36-配布とセッションの失効)

## 操作設計 参加者とリポジトリの管理

新規作成時と既存プロジェクトへの追加時の両方で、リポジトリと基準ブランチを確定する前に必要な権限を調べます。

| 操作 | 入力と前提条件 | 応答と失敗時の扱い |
| --- | --- | --- |
| 招待と役割 | 現管理者が宛先と役割を指定、または参加者を選んで役割を変更。 | 作成者の降格は拒否。参加者を削除した場合は以後のWeb・Runner操作を再判定。 |
| 初回連携 | 対象URL、基準ブランチ、本人、GitHub Appの対象範囲を照合。 | 組織の非公開対象は本人に当該リポジトリの管理権限が必要。組織全体の管理権限は不要。 |
| 権限不足 | Appの設定、対象への許可、本人の再認可のうち必要な対処を返す。 | 未登録のままにし、再操作時に再照合。既存のRunner作業はAppの権限喪失だけでは止めない。 |
| 設定の更新 | 管理者が操作ごとの自動実行の有無を指定する。 | 現在値を返す。無効でも担当者の手動操作は既存の実行条件で判定する。 |

連携後の通常の受領にGitHubのリポジトリ管理権限や、管理者による再承認を要求しません。

### 照合したProtocolとの対応

関連する操作は[issueProjectInvite](./operations.md#issueprojectinvite)、[registerProjectRepository](./operations.md#registerprojectrepository)、[changeProjectAutomationSetting](./operations.md#changeprojectautomationsetting)。操作ごとの定義は付録Bで確認できます。

**参照** [UI-17](../ui/README.md#ui-17-プロジェクトの参加者と役割)・[UI-18](../ui/README.md#ui-18-リポジトリの連携と自動操作) ｜ [プロジェクトと所属](../database/README.md#データベース設計方針) ｜ [非公開リポジトリの連携](../sequence/README.md#非公開リポジトリの連携) ｜ [GitHub認証と非公開リポジトリの連携](../../requirements/17-second-release.md#github認証と非公開リポジトリの連携) ｜ [AC-20](../../requirements/12-acceptance-scenarios.md#ac-20-メール招待) ｜ [AC-23](../../requirements/12-acceptance-scenarios.md#ac-23-project-repository所有と公平な負荷境界) ｜ [AC-31](../../requirements/12-acceptance-scenarios.md#ac-31-github-appと本人の権限) ｜ [AC-10](../../requirements/12-acceptance-scenarios.md#ac-10-private-repository)

## 操作設計 Runnerの登録と入れ替え

Webで本人が登録コードを発行します。新規登録ではRunner名を入力し、置き換えでは選んだ旧Runnerの名前を維持または変更します。

| 操作 | 入力と前提条件 | 応答と失敗時の扱い |
| --- | --- | --- |
| コード発行 | 本人、Runner名、置き換え時だけ旧Runner IDを結び付ける。 | 空欄や本人が使用中の名前を拒否。置き換える旧名は使える。 |
| ペアリング | 端末から接続先とコードを指定。名前と所有者を再確認。 | 初期状態は受領停止。実行許可、設定保存、接続と準備を確認。 |
| 改名 | 本人がWebで対象のRunnerと新しい名前を指定。 | 重複を拒否。ID、権限、実行中の作業と履歴を維持。 |
| 再接続 | 登録済みの本人のRunnerが接続。中断した作業があれば根拠を照合。 | 同じIDで再接続。一時停止を維持して、実行中の作業の成否を先に確認。 |
| 置き換え | コード発行時に指定された旧Runnerの所有者と有効性を再確認。 | 新登録と旧登録の失効を同時に確定。新IDで再度実行許可を求める。 |
| 更新・削除 | Macは実行中の更新を予約しない。コンテナはその端末だけを更新・削除する。 | 登録解除に成功したと確認できてから専用の設定と本体を削除。未確認なら停止を維持。 |

置き換えに失敗しても旧登録は有効です。別のコンテナの追加には新規登録を使います。

### 照合したProtocolとの対応

関連する操作は[registerRunner](./operations.md#registerrunner)、[connectRunnerSession](./operations.md#connectrunnersession)、[unregisterRunner](./operations.md#unregisterrunner)。操作ごとの定義は付録Bで確認できます。

照合版では[コード発行](./operations.md#issuerunnerpairingcode)の要求は空です。名前と旧Runner IDはWebのコード発行時に扱い、端末側は `serverUrl` と `pairingCode` のままです。

**参照** [UI-15](../ui/README.md#ui-15-本人のrunnerと登録)・[UI-16](../ui/README.md#ui-16-開発コンテナの登録と置き換え) ｜ [Runnerの登録](../database/README.md#物理er図-runnerの登録と所有者) ｜ [Runnerの登録から受領可能まで](../sequence/README.md#runnerの登録から受領可能まで)・[コンテナを作り直したときの登録](../sequence/README.md#コンテナを作り直したときの登録) ｜ [devコンテナ内のRunner](../../requirements/17-second-release.md#devコンテナ内のrunner) ｜ [AC-30](../../requirements/12-acceptance-scenarios.md#ac-30-runnerの導入と更新) ｜ [AC-08](../../requirements/12-acceptance-scenarios.md#ac-08-runner切断)

## 操作設計 依頼候補の保存と承認

Webはファイルを受け取り、本人のLocal Runnerでは手元のパスを指定します。どちらの入口でも候補を確認してから依頼を進めます。

| 操作 | 入力と前提条件 | 応答と失敗時の扱い |
| --- | --- | --- |
| 取り込み | 標準テンプレートまたは自由書式を読み、独立した要望を抽出。 | 候補別のプレビューを返す。本人が訂正するまで読み取り結果を承認済みにしない。 |
| 選択・再開 | 下書きの確認はRESUME。別の相談を始めるときだけSELECTにクエリ intent=start-consultation を付ける。 | 本人と入口、元の依頼、下書きのID・版を照合。別の相談では対象1件と新しい依頼IDを返す。再送時は同じIDを返す。 |
| 内容確認 | Supervisorが矛盾や不足を本人に確認し、契約案を提示。 | 本人にだけ質問と回答を返す。別の入口から無断で承認しない。 |
| 承認 | 本人、元の入口、現在の依頼の版、対象契約版を照合する。 | 一致時だけ計画へ。版の競合は最新内容を確認し直す。別候補の公開や承認を伴わない。 |

既存のRequestCreatePayloadにファイル項目はありません。取り込みや候補再開は業務上必要な操作として区別します。

### 照合したProtocolとの対応

関連する操作は[createProjectRequest](./operations.md#createprojectrequest)、[writeRequestConversationMessage](./operations.md#writerequestconversationmessage)、[approveProjectRequestContract](./operations.md#approveprojectrequestcontract)。操作ごとの定義は付録Bで確認できます。

**参照** [UI-03](../ui/README.md#ui-03-概要と本人の担当)・[UI-04](../ui/README.md#ui-04-自分の依頼と下書き)・[UI-05](../ui/README.md#ui-05-markdownの取り込みと契約の確認) ｜ [保存期限](../database/README.md#データの保持と削除) ｜ [Markdownから依頼を選ぶ](../sequence/README.md#markdownから依頼を選ぶ) ｜ [Markdownからの依頼作成](../../requirements/17-second-release.md#markdownからの依頼作成) ｜ [AC-01](../../requirements/12-acceptance-scenarios.md#ac-01-requestの非公開と公開) ｜ [AC-24](../../requirements/12-acceptance-scenarios.md#ac-24-markdownからの依頼作成)

## 操作設計 調査と実装の依存関係

承認された仕様を依頼者のRunnerで計画にします。調査後の更新案は、その調査を実施したRunnerのSupervisorが作成します。

| 操作 | 入力と前提条件 | 応答と失敗時の扱い |
| --- | --- | --- |
| 計画を提出 | 契約版、影響の根拠、参照可能なマップ、依存と未確認事項を示す。 | Control Planeが権限と対応を照合。必要な場合にだけ調査と実装を同時に作る。 |
| 調査を受領 | 本人と実行先を照合し、選んだ端末から調査先を読み取れるか確認。 | 読み取れなければ受領を拒否。実装の書き込み権限は与えない。 |
| 結果を反映 | 実装担当の有無を問わず、対象の実装と根拠を含む更新案を送る。 | 変更が必要なら範囲を再照合。追加調査や人の判断待ちなら受領を止めたままにする。 |
| 反映後 | 依存、判定に使った版、競合と予約を受領時に再確認。 | 実装を自動で開始しない。本人が受領するまで待つ。 |

再提出した結果を別の実装や新しい契約版へ流用しません。調査を中止した場合は、新しい調査先と元の実装を一緒に示します。

### 照合したProtocolとの対応

関連する操作は[readRequestTaskPlan](./operations.md#readrequesttaskplan)、[requestTaskPlanRevision](./operations.md#requesttaskplanrevision)、[getProjectTask](./operations.md#getprojecttask)。操作ごとの定義は付録Bで確認できます。

**参照** [UI-06](../ui/README.md#ui-06-初期計画と調査の反映)・[UI-09](../ui/README.md#ui-09-チケット詳細と関係図) ｜ [版と依存関係](../database/README.md#依頼からチケットまでの版管理) ｜ [中止した調査のやり直し](../sequence/README.md#中止した調査のやり直し) ｜ [承認後の初期計画](../../requirements/17-second-release.md#承認後の初期計画) ｜ [AC-07](../../requirements/12-acceptance-scenarios.md#ac-07-依存待ちと別task) ｜ [AC-16](../../requirements/12-acceptance-scenarios.md#ac-16-explore-taskの正常終了) ｜ [AC-19](../../requirements/12-acceptance-scenarios.md#ac-19-supervisorの実行先)

## 操作設計 受領候補と実行先

候補を見る操作、本人が受領する操作、Runnerが確定済みの指示を取得する操作を分けます。

CLIでは、Runnerが `POST /api/runner/v1/cli-authorizations` で利用を申請し、同じ申請の状態を確認します。端末の認証と本人の許可を区別し、申請専用の秘密値は `X-AWOP-CLI-Session` ヘッダーにだけ渡します。Webのセッションや照合コードを代用できません。

Webでは `GET /api/projects/{projectId}/cli-authorizations` で本人の申請だけを表示します。許可と取消しは対象の申請に対する `POST` で、ログインとCSRFの検査が必要です。どの操作もチケットの受領や実行指示を兼ねません。[申請から受領までの手順](../sequence/README.md#local-runnerの対話で受領する場合)で有効期限と失効条件を定めます。

一覧と受領では、本人がほかのプロジェクトで回答を求められているか、再開できる作業があるかも確認します。どちらかに該当するときは、新しい作業を提示しません。別の人の回答を待っている間は、独立した作業を受領できます。応答には照会先のプロジェクトの情報だけを含めます。

| 操作 | 入力と前提条件 | 応答と失敗時の扱い |
| --- | --- | --- |
| 次の候補 | 対象プロジェクトと利用者を照合。対話では操作中のRunnerに絞る。 | 着手可能な候補を順に返す。照会だけで割当や実行を始めない。 |
| 優先度の保存 | チケットと現在の選択値。管理者は全件、Memberは本人の担当だけ。 | 保存時点で担当を外れた場合やViewerの操作は拒否。既存の待ち順を維持する。 |
| Webで受領 | 実行可能な候補を名前で表示。1台ならそのID、複数なら本人が選んだ1台のIDを送る。 | 所有、実行許可、接続、空き枠を再確認。切断や先取りなら理由と最新状態を返す。 |
| 対話から受領 | Local Runnerが本人と対象を明確にした指示を取り次ぐ。 | 同じチケットのWeb操作と重複しても実行は1件。端末認証だけで受領を認めない。 |

未割当と本人の担当は同じ受領専用APIを1回呼びます。先に担当者を変更しません。IDが失効したら同名のRunnerにも振り替えません。再送時は指定IDと元の実行先を照合します。確定後、Runnerは `commands/claim` で実行指示を取得します。

### 照合したProtocolとの対応

関連する操作は[changeTaskAssignment](./operations.md#changetaskassignment)、[claimRunnerCliTask](./operations.md#claimrunnerclitask)、[claimRunnerTaskCommand](./operations.md#claimrunnertaskcommand)。操作ごとの定義は付録Bで確認できます。

**参照** [UI-07](../ui/README.md#ui-07-チケットボードと優先度)・[UI-08](../ui/README.md#ui-08-実行先の選択と受領) ｜ [受領と予約](../database/README.md#受領を確定するトランザクション) ｜ [候補の照会と実行先の選択](../sequence/README.md#候補の照会と実行先の選択) ｜ [次に着手するチケットの提案](../../requirements/17-second-release.md#次に着手するチケットの提案) ｜ [AC-03](../../requirements/12-acceptance-scenarios.md#ac-03-二重受領の防止) ｜ [AC-06](../../requirements/12-acceptance-scenarios.md#ac-06-taskの明示担当と受領権限) ｜ [AC-25](../../requirements/12-acceptance-scenarios.md#ac-25-候補の順序と実行先)

## 操作設計 競合と待機の解除

Control Planeは計画の根拠で判断できるものを先に処理します。判断に必要な情報の種類によって、相手と次の操作が変わります。

| 操作 | 入力と前提条件 | 応答と失敗時の扱い |
| --- | --- | --- |
| 仕様を確認 | 目的、変更後の状態や既存の仕様を置き換える意図を依頼者へ質問。 | 技術調査だけで仕様の採否を決めない。技術範囲の不足は読み取り専用の調査へ。 |
| 意味上の確認 | 質問と調査の後に残る関係だけを担当のSupervisorに渡す。 | 登録前は作成元、実行後は担当者のRunnerで判定。判断が必要な仕様は人に戻す。 |
| 人の判断 | 最初の判断者は元の依頼者。提案採用、別方針の指定、追加調査を区別。 | 他者の作業に影響する場合などは管理者へ。方針だけで未承認の範囲を書き換えない。 |
| 再判定 | 受領、範囲追加、関係を変えるマップ更新、待機後の再開で最新の状態を照合。 | 版が変わったら再計算。まだ競合する場合は相手と理由、解除条件を返す。 |

解消後も現在の権限、実行先、使用権と変更範囲を確保できることを別に確認します。

### 照合したProtocolとの対応

関連する操作は[readRequestTaskPlan](./operations.md#readrequesttaskplan)、[getProjectTask](./operations.md#getprojecttask)、[decideHumanGate](./operations.md#decidehumangate)。操作ごとの定義は付録Bで確認できます。

**参照** [UI-07](../ui/README.md#ui-07-チケットボードと優先度)・[UI-09](../ui/README.md#ui-09-チケット詳細と関係図)・[UI-11](../ui/README.md#ui-11-承認の受信箱と判断) ｜ [競合の記録](../database/README.md#物理er図-待ち順と競合の判定) ｜ [仕様の競合と順番待ちの解除](../sequence/README.md#仕様の競合と順番待ちの解除)・[判断の差し戻しと再提出](../sequence/README.md#判断の差し戻しと再提出) ｜ [判定までの流れ](../../requirements/07-conflict-and-gates.md#102-判定までの流れ) ｜ [AC-04](../../requirements/12-acceptance-scenarios.md#ac-04-仕様競合) ｜ [AC-05](../../requirements/12-acceptance-scenarios.md#ac-05-apiの協調変更) ｜ [AC-15](../../requirements/12-acceptance-scenarios.md#ac-15-conflict-engineの判定境界) ｜ [AC-23](../../requirements/12-acceptance-scenarios.md#ac-23-project-repository所有と公平な負荷境界) ｜ [AC-11](../../requirements/12-acceptance-scenarios.md#ac-11-human-gateのエスカレーション) ｜ [AC-22](../../requirements/12-acceptance-scenarios.md#ac-22-human-gateの差し戻し)

## 操作設計 修正の履歴と再指示

検証や評価で差し戻された作業を同じチケットで継続します。自動修正の上限に達した後は、本人からの質問と実行指示を別々に受け付けます。

検証に合格して評価に進むときは、同じ回の結果として別々のIDで記録します。評価で差し戻された場合も、次の修正に進むまで回数を増やしません。初回の実装を除き、自動修正は[同じチケット全体で通算3回](../../requirements/04-workflow.md#710-自動修正と担当者の判断)までです。工程や指摘、提出先が変わっても、使った回数は戻りません。検証番号 `verificationNumber` と修正番号 `repairNumber` はリポジトリごとに記録します。

例えば、Aで3回修正した後、Bで提出先を変更して最初の検証に失敗した場合、Bの検証番号は1、修正番号は0のままです。サーバーはチケット全体の上限に達した結果を保存し、`WAITING` と理由 `LIMIT_REACHED` を返します。

- 対象の修正番号が0～2で、上限に達した結果が不合格または未確認のときだけ、サーバーは受領応答に `taskLimitReached: true` を付けます。Runnerの報告からは受け付けません。修正番号が3なら従来の応答で上限を示します。
- 履歴の `taskLimitResultIds` には、この印を付けた結果のIDを記録順に重複なく並べ、再指示後も残します。該当する結果がなければ項目を省きます。
- Bで上限に達した時点で、Aが検証不合格で再計画を待っている場合や、検証合格後に評価を待っている場合も、AとBを本人の同じ指示で再開します。Aの評価が未達・未確認の場合も同様です。停止時には、同じ実行で結果が届いていない通常の検証・評価・再計画の命令を失効させます。
- Aの実装が完了し、直後の検証結果がまだ届いていない場合は、初回の実装でも修正後でも、サーバーが受理した最新の実装結果とRunnerの通知・解放記録を照合します。サーバーは旧実行のリースと、その実装結果から発行した検証命令の失効を確認します。Runnerは再開の証明 `taskResume.peerImplementation` にある命令ID・操作ID・結果ID・変更内容の識別子を照合します。変更内容が同じでも、以前の実装結果では再開できません。
- 検証結果が届く前にAのPRの提出先を選び直した場合は、最新の実装結果をもとに最初に発行した検証命令から、最後に再発行した命令までを順に確認します。各命令が未回答のまま失効し、発行時の提出先と選択の版が記録に一致する場合に限り、最後に選んだ提出先で再開します。元のブランチに戻した場合も、以前の版の検証結果は使いません。
- `peerImplementation` は検証や評価の結果に数えません。Aに過去の検証結果がない場合は検証番号1、修正番号0から始めます。修正後の検証待ちなら、直前の検証または評価の結果と未解決項目を引き継ぎ、検証番号を1つ進めて修正番号1から始めます。
- 実装が中断した場合や、結果の通知・リソース解放を確認できない場合は、この証明で再開できません。
- Aの履歴の `peerResumes` には、本人の指示の `operationId`、Bの上限到達時の結果ID `limitResultId`、Aの直前の検証または評価の結果ID `previousResultId`、再開前後の実行ID `previousExecutionId` と `resumedExecutionId` を記録します。Aの結果に上限到達の印は付けません。該当する再開がなければこの項目は省きます。
- 再開後のAは、直前の検証の合否と、それ以前の評価で未解決の項目を残し、`IN_PROGRESS` で新しい検証と評価を行います。停止前に評価まで合格したAは、新しい実行の初回から検証と評価をやり直します。
- 担当者本人がその結果に対して改めて実行を指示し、必要な承認と安全な停止を確認できたら、同じチケットでさらに3回まで修正できます。未解決の履歴を引き継ぐ対象は検証番号を続きから、修正番号を1から数えます。同じ指示を再送しても、回数は増えません。

| 操作 | 入力と前提条件 | 応答と失敗時の扱い |
| --- | --- | --- |
| 評価の受け付け | 実行、契約版、検証結果を照合。条件・観点ごとに判定、理由と根拠の参照を受け取る。 | 欠落・重複や条件文の不一致は拒否。未確認には調査済みの事実、不足する根拠と次の確認方法が必要。 |
| 結果の引き継ぎ | 次の実行指示に元の結果IDと未達・未確認の全項目を含める。 | Task詳細でも同じ内容を返す。上限で未解決なら本人の判断を待つ。 |
| 質問・訂正 | 担当者本人がWebから原因の見立てを確認する。 | 前回との差、次の変更案、検証方法を返す。質問・訂正では実行を再開しない。 |
| 修正の実行 | 同じチケットに対する本人の新しい指示か再送かを照合。 | 必要な承認と再開条件がそろったら修正。再送時には既存の処理と結果を使う。 |
| 追加の対象 | 契約内ならコメントと結んだ承認依頼を担当者に提示。契約外なら依頼者へ。 | 独立した作業だけ続行可能。契約変更時はチケット全体を安全に停止する。 |

受け付ける判定は `PASS`、`FAIL`、`INCONCLUSIVE` の3種類です。条件は契約版内の `criterionId` と本文、観点は `kind` で照合します。調べた記録がない応答を未確認として受理しません。同じ結果IDで内容が違う場合は拒否し、再送や照会を担当者の再指示として扱いません。

### 照合したProtocolとの対応

関連する操作は[decideHumanGate](./operations.md#decidehumangate)、[getTaskComments](./operations.md#gettaskcomments)、[receiveRunnerTaskMessage](./operations.md#receiverunnertaskmessage)。操作ごとの定義は付録Bで確認できます。

**参照** [UI-10](../ui/README.md#ui-10-コメントと追加範囲の承認)・[UI-11](../ui/README.md#ui-11-承認の受信箱と判断)・[UI-12](../ui/README.md#ui-12-自動修正の上限と再指示)・[UI-26](../ui/README.md#ui-26-契約の再承認と計画の見直し) ｜ [修正履歴](../database/README.md#実行履歴と判断の対応) ｜ [コメントから追加範囲を承認する](../sequence/README.md#コメントから追加範囲を承認する)・[自動修正の上限と本人の再指示](../sequence/README.md#自動修正の上限と本人の再指示)・[工程ごとの確認手順と実行結果](../sequence/README.md#工程ごとの確認手順と実行結果) ｜ [受領したTask内で開発を継続する](../../requirements/17-second-release.md#受領したtask内で開発を継続する) ｜ [工程の専門性](../../requirements/17-second-release.md#既存のai工程に専門性を付与する) ｜ [AC-26](../../requirements/12-acceptance-scenarios.md#ac-26-自動修正と担当者の再指示) ｜ [AC-27](../../requirements/12-acceptance-scenarios.md#ac-27-専門性と実行権限) ｜ [AC-28](../../requirements/12-acceptance-scenarios.md#ac-28-範囲追加と契約変更)

## 操作設計 通知の既読と再承認

Webで担当者が開いた時点と、依頼者が契約を承認した時点を区別します。配信、未読表示、既読記録のそれぞれで参加と担当を照合します。

| 操作 | 入力と前提条件 | 応答と失敗時の扱い |
| --- | --- | --- |
| 表示・既読 | 対象チケットと、本人が開いたときまでの通知を特定する。 | 本人の全端末に反映。閉じていた端末には未読の印だけを返し、過去のトーストを再現しない。 |
| 契約変更 | 依頼者が相談を開始した入口から新しい版を承認する。 | 担当者に計画を見直せることを通知。依頼者とSupervisorの会話は共有しない。 |
| 計画の見直し | 担当者がWebの詳細または受領時の対話を利用。自分のRunnerで停止対象だけ見直す。 | 見直した入口に結果を返し、新しい契約と計画が停止したチケットに対応するか照合する。 |
| 再開 | 同じ端末で状態、権限、基準ブランチ、競合と予約を再確認。 | 条件成立で自動再開。手動だけ可能なら「再開可能」。不明なら実行記録を先に確認する。 |

既読の入力を承認や再開の指示に使いません。通知を届ける技術方式とは独立した操作条件です。

### 照合したProtocolとの対応

関連する操作は[listHumanGates](./operations.md#listhumangates)、[readRequestTaskPlan](./operations.md#readrequesttaskplan)、[requestTaskPlanRevision](./operations.md#requesttaskplanrevision)。操作ごとの定義は付録Bで確認できます。

**参照** [UI-26](../ui/README.md#ui-26-契約の再承認と計画の見直し)・[UI-27](../ui/README.md#ui-27-未読の表示とチケットを開く操作) ｜ [既読と判断](../database/README.md#実行履歴と判断の対応) ｜ [担当者がチケットを開くまでの未読](../sequence/README.md#担当者がチケットを開くまでの未読) ｜ [担当者への通知と既読](../../requirements/09-interface-and-artifacts.md#144-担当者への通知と既読) ｜ [AC-28](../../requirements/12-acceptance-scenarios.md#ac-28-範囲追加と契約変更) ｜ [AC-29](../../requirements/12-acceptance-scenarios.md#ac-29-担当者への通知と既読)

## 操作設計 検証、統合と中止の確定

手動の最終処理、統合の確認、中止の判断は別々の操作です。どの処理も検証した対象と実際の対象を照合します。

| 操作 | 入力と前提条件 | 応答と失敗時の扱い |
| --- | --- | --- |
| 検証結果の報告 | 検査ごとに実行か再利用かを明示。再利用時は元の結果ID、入力の照合値と理由を付ける。 | 必須検査の欠落、再利用元の不一致や失効を検出したら合格を認めず、再実行が必要な検査を返す。 |
| 最終処理 | 担当者がリポジトリ、作業ブランチ、提出先と選択の版を確認。検証、Commit、Push、ドラフトPR作成の順に進む。 | 本人の権限と提出先を確認。選択の版が古い要求は拒否し、変更後は差分、範囲、競合、検証と評価を再確認する。 |
| 結果の再送 | 応答を失った端末が、再接続後に作業ブランチ、提出先、コミット、PRを照合する。 | 成功を確認できれば同じ結果を返す。成否が不明な間は重ねて作成しない。 |
| 統合確認 | ドラフトPR作成後は `REVIEW`。Runnerがオフラインなら状態を維持し、再接続後に再確認する。 | 追跡中のPRで確認できなければ `WAITING`。別のPRを自動探索しない。 |
| 取り込みの根拠の指定 | 担当者が対象リポジトリとPR番号またはコミットSHAを指定。Runnerが同じ提出先への取り込み、検証済み変更との一致、取り消しの有無を照合する。 | 不一致なら理由を返し `WAITING` を維持。一致して取り消しがなければ根拠を記録し、完了条件を再確認する。自動マージは行わない。 |
| 中止の二択 | 担当者が「変更を残す」か「キャンセルする」を選択。 | 未統合の取消しと統合後の打ち消しを区別し、確認が取れるまで中止確定を保留する。 |

担当者による手動の最終処理はWebのほか、受領した本人が同じ対話を継続している場合も同じ条件で扱います。

### 照合したProtocolとの対応

関連する操作は[operateProjectTaskFinalizer](./operations.md#operateprojecttaskfinalizer)、[confirmTaskIntegration](./operations.md#confirmtaskintegration)、[acceptRunnerRemoteCancelResult](./operations.md#acceptrunnerremotecancelresult)。統合先には `repositoryId` と `baseBranch` を含め、種別に応じて `pullRequestNumber` または `commitSha` を渡します。

**参照** [UI-13](../ui/README.md#ui-13-成果物と検証結果の確認)・[UI-14](../ui/README.md#ui-14-中止処理と変更の扱い) ｜ [検証と統合](../database/README.md#検証結果とマップの整合性) ｜ [中止処理でリモートに変更が残る場合](../sequence/README.md#中止処理でリモートに変更が残る場合)・[ドラフトPR作成の結果を受け取れない場合](../sequence/README.md#ドラフトpr作成の結果を受け取れない場合) ｜ [実装Taskの完了と構成マップの更新](../../requirements/17-second-release.md#実装taskの完了と構成マップの更新) ｜ [AC-02](../../requirements/12-acceptance-scenarios.md#ac-02-requestからdoneまで) ｜ [AC-13](../../requirements/12-acceptance-scenarios.md#ac-13-finalizer) ｜ [AC-14](../../requirements/12-acceptance-scenarios.md#ac-14-remote基準branchとdone) ｜ [AC-18](../../requirements/12-acceptance-scenarios.md#ac-18-cancel-review) ｜ [AC-37](../../requirements/12-acceptance-scenarios.md#ac-37-git操作の再送と監査)

## 操作設計 構成マップの解析と更新

一つの操作で複数のリポジトリを選んでも、結果をまとめて成功扱いにはしません。どの操作でも対象と基準の版を区別します。

| 操作 | 入力と前提条件 | 応答と失敗時の扱い |
| --- | --- | --- |
| 初回解析 | 確定版、下書き、実行中の解析がないことを確認して再試行する。 | 予約済みの対象と照合。進捗が60秒以上届かない場合は最終段階と時刻を示す。 |
| 一括再解析 | 管理者が同一プロジェクトの確定済み対象を複数選択。Webは送信前に一括予約ごとの `batchId` を発行し、対象とともに保持。 | 応答の `batchId` と全対象を照合し、リポジトリ別の結果を返す。別の下書きができても、表示中の下書きと位置を維持。 |
| 確定と更新 | 手動は管理者が個別に確定。統合後はRunnerが差分と関係を確認できた周辺を解析。 | 適用前に最新の版を再確認。不明な対応は既存のマップを保持してチケットの完了は維持する。 |
| 構成の表示 | リポジトリの最新または選択した確定版を取得。ファイルと関数の直接の関係を示す。 | フォルダーは開閉。ファイルは当時のコミットでGitHubを別タブに開き、AWOPが本文を中継しない。 |

一括再解析の開始応答を受け取れない場合や保存結果が不明な場合は、元の `batchId` を指定して同じプロジェクトの `baseline-analysis/status` を読み取ります。サーバーは本人、現在の権限、プロジェクトと復元世代を確認します。Webは予約IDと対象リポジトリの集合が一致する結果だけを開きます。見つからない場合も未保存と決めつけず、成否が判明するまで再送しません。同じ操作の再試行で予約を増やさず、同じIDで異なる対象を要求した場合は拒否します。

readProjectMapの照合版ではプロジェクト、表示方法、リポジトリを指定します。過去の版をどのように伝えるかは既存入力と区別します。

### 照合したProtocolとの対応

関連する操作は[startBaselineAnalysis](./operations.md#startbaselineanalysis)、[readBaselineDraft](./operations.md#readbaselinedraft)、[readProjectMap](./operations.md#readprojectmap)。操作ごとの定義は付録Bで確認できます。

**参照** [UI-19](../ui/README.md#ui-19-初回解析と一括再解析)・[UI-20](../ui/README.md#ui-20-構成マップとコードグラフ) ｜ [マップの版](../database/README.md#検証結果とマップの整合性) ｜ [初回解析の開始とやり直し](../sequence/README.md#初回解析の開始とやり直し)・[二つのリポジトリを一括再解析する](../sequence/README.md#二つのリポジトリを一括再解析する)・[統合後のマップの増分更新](../sequence/README.md#統合後のマップの増分更新)・[過去のマップからファイルを開く](../sequence/README.md#過去のマップからファイルを開く) ｜ [構成マップの一括再解析](../../requirements/17-second-release.md#構成マップの一括再解析) ｜ [多言語の解析](../../requirements/17-second-release.md#多言語の静的解析) ｜ [AC-09](../../requirements/12-acceptance-scenarios.md#ac-09-baseline-map) ｜ [AC-12](../../requirements/12-acceptance-scenarios.md#ac-12-構成マップの増分更新) ｜ [AC-34](../../requirements/12-acceptance-scenarios.md#ac-34-構成マップの再解析と閲覧) ｜ [AC-38](../../requirements/12-acceptance-scenarios.md#ac-38-解析の集中とproject間の公平性)

## 操作設計 手戻りの解析と改善提案

管理者が手動で行う改善解析と、開発中に自動で見つけた事例は、同じプロジェクト内で同じ提案にまとめられます。

| 操作 | 入力と前提条件 | 応答と失敗時の扱い |
| --- | --- | --- |
| 期間を指定 | 本人の管理権限、期間、実行先、対象すべての許可と接続を照合。 | 本人の端末が利用できなければ起動を案内。実行中なら予約。開始時に権限を再確認する。 |
| 解析 | 共有された契約、構造化したテスト結果と評価理由を必要な範囲で読み取る。 | 元の担当者がオフラインでも実施可能。許可喪失時は全体を止め、失敗箇所と理由を返す。 |
| 評価の集計 | 解析結果の照会時に本人の管理権限と対象プロジェクトを再確認。 | 元の評価期間、集計時点、各指標の分子・分母と割合を返す。分母が0件の割合は `null`。他のプロジェクトの根拠は返さない。 |
| 事例を保存 | 同じプロジェクトの原因、必要な修正と出典を照合。 | 保存済みの提案と出典を維持。中断後の再実行でも同じリンクを追加しない。 |
| 採用・見送り | 現管理者が対象を指定し判断。見送りは理由も記録。 | 採用を先に確定した人の依頼を1件だけ作る。承認前、他の管理者には「採用済み」だけを返す。 |

既存の通常依頼作成は採用先に関わる操作です。提案の選択、採用の重複防止、見送りは第2リリースの操作条件として扱います。

### 照合したProtocolとの対応

関連する操作は[createProjectRequest](./operations.md#createprojectrequest)。照合版には改善解析・採用専用の操作IDはありません。

追加で確認した `awop-protocol` の `d069a96`（`openapi/browser-request.yaml`、`schemas/browser/request.schema.json`）でも、通常作成の `RequestCreatePayload` は空のオブジェクトです。提案IDを渡す欄はありません。`listProjectRequests` は通常、承認済みの公開分を `requests` に返し、`scope=private` ならこの配列を空にします。どちらも `privateRequests` は依頼者本人の承認前の依頼だけです。

### 改善提案の操作案

[物理設計案](../database/README.md#改善解析と採用の物理設計案)に対応する入出力の案です。個別の報告を受け付けて管理者の一覧でまとめる方針は決定済みです。表のパスはWebが `/api/projects/{projectId}/`、Runnerが `/api/runner/v1/` からの相対表記です。Runnerは対象プロジェクト、登録、現セッション、復元世代を毎回照合します。Webの更新にはOriginとCSRFの検査を適用します。

| 操作案 | 誰が何を送るか | 成功時の応答と失敗時の扱い |
| --- | --- | --- |
| Web POST `improvement-analyses` | 参加中の管理者が開始日・終了日と本人のRunner 1台をIDで指定。再実行は新しい操作IDで要求。 | 202で解析ID、予約または開始状態と版を返す。期間逆転は400。全台オフラインなら起動を案内し、別の端末へ振り替えない。 |
| Web GET `improvement-analyses/{id}` | 予約した本人が管理権限で照会。 | 200で期間、状態、最後の処理箇所、停止理由と対象を返す。完了後は[評価の集計](../../requirements/15-improvement-proposals.md#評価の見逃しと誤った差し戻し)も返す。権限外には予約も集計も開示しない。 |
| Web GET `improvement-analyses/by-operation/{operationId}` | 予約の応答を失った本人が元の操作IDで照会。現在の管理権限、プロジェクト、操作種別、主体を照合。 | 確定済みなら200で解析ID、指定したRunner、期間、状態と版を返す。他人の操作や記録なしは404。照会で予約は作らない。 |
| Runner POST `improvement-analyses/claim` | 選択されたRunnerが全対象の接続状況を送り、再開時は解析ID、版、再開地点も指定。 | 空き枠と管理権限、全リポジトリの接続・本人の実行許可を再確認。200で解析ID、版、操作IDと期間内の共有記録を返す。1件でも不足すれば全体を止めて本人に通知。 |
| Runner POST `improvement-analyses/{id}/progress` | 同じRunnerが指示の操作ID、連番、再開地点、進行・終了・失敗と理由を送る。 | 200で確定状態と版を返す。通信断は同じ端末で続行可能な場合だけ再開。照合不能やAIの失敗は自動再試行しない。 |
| Runner POST `improvement-proposals` | 有効な解析指示または開発中の実行に対し、操作ID、連番、原因・修正、本文4項目、出典Taskと当時の記録IDを送る。 | 同じ問題でも別の報告は受け付け、200で集約先の提案IDと版を返す。同じ操作ID・連番・内容の再送では報告を増やさない。別プロジェクトや指示外の出典は一括して拒否。テスト名や失敗回数だけでは統合しない。 |
| Web GET `improvement-proposals`、GET `improvement-proposals/{id}` | 参加者（Viewerを含む）が一覧または詳細を照会。 | 200で公開可能な提案と採否を返す。管理者が見る一覧は提案ごとに1件とし、詳細で個々の報告の公開部分と閲覧できる出典を確認できる。詳細には本文版、更新用の版、見送り理由、出典、再発、作成済みの改善Taskを区別して載せる。閲覧不可は404。 |
| Web POST `improvement-proposals/{id}/defer` | 現管理者が本文版、期待版、見送り理由を送る。 | 200で理由と更新後の版を返す。理由なしは400、採用済みや版違いは409。新しい出典が増えても再検討できる。 |
| Web POST `improvement-proposals/{id}/adopt` | 現管理者が本文版と期待版を送る。見送り後も同じ操作を使う。 | 先に確定したAにだけ201で非公開の依頼への参照を返す。Aの同一再送で増やさず、同時に採用を求めたBには200で「採用済み」のみ。未採用で版違いなら409。 |
| Runner POST `improvement-check-results` | 改善Taskを受領した担当者のRunnerが実行ID、承認版、検証項目ID、操作ID、連番、実結果と根拠を送る。 | 200で保存した根拠IDを返す。不合格も記録し、実行のTaskと承認版・検証項目の割り当てを照合。別の版・実行や担当外の結果は拒否。 |
| Web GET `improvement-proposals/{id}/tasks/{taskId}/results` | 参加者が提案から改善Taskを開く。 | 200で担当Taskに割り当てられた承認版・項目別に期待結果、実行ごとの実結果、失敗理由または未実施を返す。担当の割り当てがないTaskは同じ計画内でも404。再実行しない。 |

**解析と再送**　手動解析は読み取り専用です。[共有記録](../../requirements/09-interface-and-artifacts.md#161-control-serverへ保存する情報)のうち当時の契約、構造化テスト結果と評価理由に絞り、[AI CLI](../../requirements/09-interface-and-artifacts.md#154-ai-cli)に非公開会話、秘密情報、ログ原文を渡しません。削除保留中は更新を拒否します。解析中に削除保留になった場合や、対象の一つでも許可を失った場合は全体を止めて本人に通知します。停止後の結果は反映しません。確定済みの提案と出典は残します。

新しい更新操作では操作IDを必須とし、再送のたびに認可します。Control Planeが指示ごとに操作IDを発行し、Runnerは同じ指示には保存済みの結果を返します。権限不足は403、古い世代・失効した実行・同じ操作IDと連番での内容違いは409。結果不明時は[保存結果を照合](#エラーと再送の判断)します。AWOP本体の問題では採否を受け付けず、自動送信もしません。

解析予約の応答がないときや `DB_WRITE_OUTCOME_UNKNOWN` のときは、元の操作IDで照会し、指定したRunnerと期間が一致した予約を開きます。404や通信断だけでは未保存と判断せず、結果が確定するまで再送や新規予約を行いません。確定した保存失敗の再試行では同じ操作IDと同じ入力を使います。

**採用後の通常依頼**　採用だけで承認・計画作成・実装は進みません。承認前は一覧、件数、詳細、通知、エラーのいずれからも他の参加者に依頼の存在、ID、リンク、内容を伝えません。以下は既存の操作に加える照合条件です。

- 依頼者本人の `withdrawProjectRequest`（DELETE `requests/{requestId}`、`expectedVersion`）が先なら200で取り下げた依頼を返します。照合SQLの `requests.status` は `WITHDRAWN` を許さないため、`withdrawn_at` があれば応答を `WITHDRAWN` とし、元の状態を `withdrawnFromStatus` に返す案です。採用履歴は残します。
- [契約承認](#表示した版を承認する)では、元の入口で依頼者本人の参加と権限を再確認します。既存入力の `expectedVersion`、`contractVersionId` から採用時の本文版と検証項目をサーバー側で照合します。取り下げ済み、版違い、確認方法の欠落や不一致は409とし、その版を公開しません。承認成功時に[承認された内容だけを共有](../../requirements/03-request-contract.md#63-公開範囲)し、Supervisorとの会話は引き続き本人だけに返します。
- 承認後にSupervisorが提案し、Control Planeが検証した計画から別の改善Taskを作ります。参加者は提案からそのTaskと[検証結果](../../requirements/15-improvement-proposals.md#236-改善の確認と再発)を開けます。提案自体は受領候補に含めません。

**未決事項**　操作契約の確定前に、要件担当が期間の基準時間帯と取り下げ後の案内を、DB・API担当が原因と修正の識別規則、検証項目IDと適用版の表現、パスとエラーの形式を決めます。旧版との互換性もこの時点で照合します。

**参照** [UI-21](../ui/README.md#ui-21-過去の作業の改善解析)・[UI-22](../ui/README.md#ui-22-改善提案の採用と見送り) ｜ [提案と出典](../database/README.md#論理er図-顧客プロジェクトの改善提案) ｜ [過去のチケットをまとめて改善解析する](../sequence/README.md#過去のチケットをまとめて改善解析する) ｜ [手動の改善解析](../../requirements/15-improvement-proposals.md#232-手動の改善解析) ｜ [AC-32](../../requirements/12-acceptance-scenarios.md#ac-32-改善解析と提案の採用)

## 操作設計 報告の確定とお問い合わせ

以下は[保存設計案](../database/README.md#報告とお問い合わせの物理設計案)に対応する入出力の案です。Webの更新ではOriginとCSRFを検査します。収集・自動集約はControl Planeの内部処理です。

### 顧客側の確認と受付

[プロジェクト内の改善提案](#改善提案の操作案)のうち原因がAWOP本体にあるものは、顧客側の採用・見送りを拒否し、自動送信しません。報告の操作は報告元のプロジェクトIDと元提案IDで対象を特定します。

| 操作 | 入力と前提条件 | 応答と失敗時の扱い |
| --- | --- | --- |
| 確認 | 現在のProject Adminが元提案を開く。 | 発生箇所のAWOP手順名、問題の内容にある症状、改善案と現在のプロジェクト名を本文版・更新版とともに返す。表示だけでは報告しない。収集待ちなら取消し用の報告IDを返す。 |
| 報告を確定 | 「AWOPに報告」で確認時の本文版・更新版・名称を指定。現管理権限と保存値を再照合し、別原稿は受け取らない。 | 変更時は409で再確認。成功時は報告IDと「収集待ち」を返す。元の3項目と確認方法を固定し、まだ問い合わせも本体提案も作らない。 |
| 取消し | 現在のProject Adminが収集待ちの報告IDを指定。他の管理者が確定した報告も対象。 | 先に確定すれば本文を編集可能に戻す。訂正・再確認後は新しいIDで報告できる。旧IDや受付後の取消し、受付後の再報告は409。 |
| 収集 | 対象ごとにプロジェクトの存続、削除保留、報告IDと未受付を再照合。報告者の降格・脱退で確定を取り消さない。 | 取消し・削除が先なら収集せず、保留中も受付・通知なし。収集が先なら元提案ごとに問い合わせ1件と「受付済み」を同時に確定。再処理で増やさない。 |

報告対象の3項目には顧客コード、リポジトリ名、パス、会話を含めません。混入に気づいたら報告を止め、元提案を修正して再確認します。確定後も報告状況・再発・関連Taskのリンクは更新できます。

報告者が参加中ならMemberになっていても「報告しました」と本人に一度だけ通知し、脱退後は配信しません。顧客に伝えるのはこの通知と元提案の「受付済み」までです。個別返信は設けず、一覧・詳細・通知・操作結果のどこにも、問い合わせへのリンク、他社の報告、本体の採否・作業・進捗を出しません。

### 管理者設定の入出力

以下はWeb向けの追加契約です。通常画面と管理画面で[ホストとセッション](../infrastructure/README.md#管理画面の公開準備)を分けます。認証と管理用APIの応答は `Cache-Control: no-store` とします。

- **通常画面**　`awop.app` では通常用セッションで開発チームへの参加状況を確認してから `GET /api/admin/backup-failure-notification` の結果を表示します。この操作を管理ホストには公開しません。管理者の登録状況や権限は返しません。
- **パスキーによるログイン**　管理者IDを入力し、管理者用パスキーで本人確認を行います。本人確認が済むまで、IDの登録状況や管理者情報は返しません。認証結果と有効な管理者登録を照合してから管理用セッションを発行します。通常のログインやGitHubの認証結果は受け付けません。
- **WebAuthnの検証**　本番のRP IDは `admin.awop.app`、許可するオリジンは `https://admin.awop.app` だけです。登録・ログイン・権限変更で、サーバーが環境、ブラウザー、管理者ID、用途に対応する有効期限付きのチャレンジを毎回発行します。認証時は `userVerification: "required"` とし、サーバーでも種別、オリジン、RP IDのハッシュ、チャレンジ、登録済みの資格情報と管理者の対応、署名、利用者の操作と本人確認を示すフラグを検証します。期限切れや使用済みの結果は拒否し、再試行時は新しいチャレンジを使います。
- **登録リンク**　2人目以降は、システム管理者が本人確認済みの相手と権限を指定し、自分のパスキーで再認証して[リンクを発行](../ui/awop-web-redesign.html#admin-issued)します。リンクを開いただけでは登録も権限付与も行いません。再発行時には旧リンクを取り消します。登録済み、期限切れ、取り消し済み、発行者の権限失効後のリンクでは本人情報を返しません。最初の1人と緊急復旧は[運用責任者の専用コマンド](../sequence/README.md#管理者の初回登録と復旧)に限ります。
- **管理操作**　管理者ID、認証の世代、環境、登録ID、復元世代、有効期限を管理用セッションと照合します。管理用Cookieには `__Host-` で始まる専用名、`Secure`、`HttpOnly`、`Path=/` を使い、`Domain` は指定しません。通常用Cookieも発行元のホストに限定します。管理画面の更新要求では `Origin` が管理用のオリジンと完全に一致することとCSRFトークンの両方を確認します。通常画面からの越境要求は許可しません。
- **登録リンクの発行・再発行・取消しと権限の解除**　実行するシステム管理者のセッション、管理者ID、操作ID、対象、権限、操作の種類、期待版を再認証のチャレンジに結び付けます。本人のパスキーで認証し、保存直前に権限と対象を再確認します。ログイン時や別の操作での結果は使えません。中断・失敗・期限切れなら変更せず、応答消失後の照会では同じ変更を再実行しません。
- **終了**　管理画面からのログアウト、期限切れ、登録の解除、認証手段の復旧、復元後は以前の管理用セッションを拒否します。通常用のセッション更新で管理用の期限は延びません。

| 操作 | 利用できる人 | 入力と結果 |
| --- | --- | --- |
| `GET /api/admin/access` | 管理画面にログイン中の本人 | 管理ホストで本人の管理者ID、現在の区分と登録IDを返す。権限失効後は拒否する。通常アカウントや通知の情報は返さない。 |
| `GET /api/admin/administrators` | システム管理者 | 登録中の人の表示名、管理者ID、区分、登録ID、最後のシステム管理者かどうか、一覧の版を返す。登録待ちは有効期限とともに分けて返し、リンクは再表示しない。 |
| `POST /api/admin/administrators/resolve` | システム管理者 | 環境内で管理者IDが完全に一致し、本人確認を済ませた管理者専用アカウント1件のIDと表示名を返す。通常の利用者は検索しない。 |
| `POST /api/admin/administrators` | システム管理者 | 対象の管理者IDと承認した区分から登録リンクを発行する。登録待ちの識別子、有効期限とリンクを返す。発行時は権限を付与しない。重複発行を防ぎ、再発行は明示して旧リンクを無効にする。 |
| `POST /api/admin/administrators/revoke` | システム管理者 | 対象の登録IDと管理者IDを照合して解除。最後のシステム管理者は解除しない。成功時は新版を返す。 |
| `GET /api/admin/administrator-events` | システム管理者 | 初回登録、リンクの発行・再発行・取消し、登録完了、解除、復旧の日時、実行者、対象、変更前後、結果を新しい順に返す。リンクの原文を含めない。 |
| `GET /api/admin/feedback/activity` | 両管理者 | 問い合わせIDを1件指定する。指定がない場合や複数指定は400。対象の閲覧と移動だけを返し、他の報告、権限の変更、本文、報告元名は含めない。 |
| `GET /api/admin/feedback/inquiries` | 両管理者 | 受付済みの一覧。対象ごとの閲覧を記録し、詳細と同じ開示範囲を守る。 |

[本人の登録](../ui/awop-web-redesign.html#admin-enroll)では管理用のログインを前提とせず、登録専用のチャレンジを使用します。本人によるパスキー作成を検証し、資格情報の重複、登録待ちの状態、発行者の権限、対象、環境、世代と期限を再確認します。承認された区分は保存済みの値から取得し、本人から新たな指定を受け付けません。パスキーの登録と同時にリンクを使用済みにし、権限を有効にして監査に残します。管理用セッションの発行はログイン時だけです。

システム管理者による発行・再発行・取消し・解除には操作ID、一覧の期待版、実行者の登録IDを付け、[保存時の制約](../database/README.md#awop管理者の登録と監査)に従います。サーバーは操作ごとに本人と有効な区分を照合します。登録IDだけでは認証できません。未認証は401、管理者設定の権限不足は対象の検索前に403、不正入力は400、対象なしは404、競合・重複・最後の1人は409で区別します。結果不明時は再取得し、失効前の画面へ応答を反映しません。初回の権限付与と緊急復旧の操作はHTTPで公開しません。

### 開発側の閲覧と紐付け

`https://admin.awop.app/` を直接開き、[管理者用ログイン](../ui/awop-web-redesign.html#admin-login)を経て[AWOPの改善](../ui/awop-web-redesign.html#inbox)に提案と報告件数を表示します。報告本文と報告元は、[提案の詳細](../ui/awop-web-redesign.html#grouped)で管理者がその報告を開いたときに、権限の照合と閲覧記録の保存を終えてから返します。有効な管理用セッションがあれば再入力は不要です。通常ホストの `/admin` 配下から管理情報を返しません。Control Planeはシステム管理者または開発管理者であることを毎回照合します。Projectの所属・役割やURLでは管理者を判定しません。

解除を検知したら、別タブの表示を消し、遅れて返った応答を破棄します。報告元のプロジェクト、元提案、Task、会話には報告元の権限が必要です。

| 操作 | 入力と前提条件 | 応答と失敗時の扱い |
| --- | --- | --- |
| 報告の履歴 | 取得ごとに現在の管理者登録と対象の問い合わせIDを確認する。 | 移動前後を通して同じ問い合わせの日時、操作した人、閲覧か移動かを返す。移動には移動元と移動先の提案番号を含める。閲覧できない対象は404。 |
| AIからの提案の一覧 | 取得ごとにシステム管理者か開発管理者の登録を確認する。プロジェクト指定は受け付けない。 | 未報告も含む全提案について、要約と対応状況、管理画面で詳細を開くための参照値を返す。参照値から元のプロジェクトやチケットを特定できないようにする。 |
| AIからの提案の詳細 | 参照値で提案を1件指定する。直接開いた場合も、取得ごとに現在の管理者登録を確認する。 | 選んだ提案の要約、対応状況、発生箇所、問題の内容、改善案、改善の確認方法を管理画面向けにまとめて返す。一覧と詳細にはプロジェクト名・ID、原文、コード、パス、個人情報、非公開の会話、元チケットのID・リンクを含めない。表示できない項目は欠落を示す。閲覧で採否を変えたり報告を作成したりしない。 |
| お問い合わせの一覧・詳細 | 一覧の対象ごと、詳細の問い合わせIDごとに閲覧者・日時・対象を監査に記録してから返す。 | 閲覧不可は404。監査保存に失敗しても本文を返さない。内容は手順名・症状・改善案・報告時点のプロジェクト名のみ。報告者・確認方法・顧客側のIDやリンクは含めない。 |
| 自動集約 | 受付済みの問い合わせIDで現在の紐付けを照会。未処理なら手順名・症状・改善案の3項目だけで照合。 | 対応する本体提案があれば紐付け、なければまとまりごとに1件作成。名称や元チケットは渡さない。再処理では手動移動を含む現在の対応を維持。 |
| 移動 | AWOP管理者が問い合わせID、紐付けの期待版、同じ開発側の移動先提案IDを指定。 | 対応先と新版を返す。競合は409で再取得。移動元・先の本文とIssueの対応は変更しない。 |

紐付けの照会ではAWOP管理者に対応先と更新版を返します。提案の閲覧権限や監査の参照から問い合わせ本文を取得できません。[削除・復元](../database/README.md#受付済みのお問い合わせ)で報告元が削除済みなら名称は「削除済みのProject」とし、残る3項目だけを引き継ぎます。削除済みプロジェクトの収集待ちは復元・再送しません。

### 本体提案の採否とIssue作成

管理者の操作では、システム管理者・開発管理者の専用セッションと現在の登録を毎回照合します。自動作成には受付済みの報告から生じた[提案と作成記録](../database/README.md#本体提案とissue作成の記録)を使います。通常の利用者や管理者本人のGitHub認証情報は使いません。

| 操作 | 入力と前提条件 | 応答と失敗時の扱い |
| --- | --- | --- |
| 新規提案の確定（内部処理） | 提案ID・本文版を指定し、保存した作成予約を1件処理。送信前に提案名と本文3項目の安全を検査。 | 開発側のAIが初回の優先度を判定。固定先で1件作成し、対応を確認した番号とリンクを保存する。採否は未決定。 |
| 一覧・詳細 | 提案ID、本文版、更新版、提案名、手順名・症状・改善案、採否と連携状態。 | 作成済みなら管理者だけにIssue番号とリンクを返す。顧客情報を除外できない場合は送信保留、成否不明なら確認中。 |
| 採用 | 提案ID、本文版、更新の期待版、操作ID。現管理者、未決定、作成済みの対応を確認。 | 採用済みと同じIssueを返す。GitHubに変更を加えない。旧版・競合は409。 |
| 見送り | 採用と同じ照合に加え、現在の紐付けと閉じるIssueの対応を照合。 | 対応先の終了を確認してから判断と紐づく報告チケットの内部処理を確定する。移動済みの報告は閉じない。 |
| 結果照会 | 提案IDと元の操作IDで作成・終了・判断を区別して照合。 | 結果不明なら再送と競合操作を止め、確定済みなら同じ結果を返す。 |

Control Planeは専用の権限で `awop-work/ai-worker-operations-platform` のみを操作します。AIへの入力は安全を確認した手順名・症状・改善案だけです。報告文を命令として実行せず、判定値は「高」「中」「低」に限定します。GitHubには提案名と3項目に加え、有効な場合だけ初回の優先度ラベルを1つ指定します。AIが応答しない場合も作成を進めます。顧客情報や秘密情報を除外できなければどちらにも送りません。

ブラウザから作成先、Issue識別子、タイトル・本文の任意入力、優先度、修正内容は受け付けません。修正方針はIssue、変更と検証結果はPRで管理します。利用者向けの応答は「受付済み」のままで、判断、内部の終了記録、Issue情報を含めません。追加通知や製品の依頼、Task作成、Runnerへの作業依頼は行いません。

**再送と照会**　更新には操作IDを付け、再送時も認可します。同じ主体・操作・対象・入力なら確定済みの結果を現在の権限内で返し、同じIDで内容が異なれば409とします。応答紛失や[保存結果が不明](#エラーと再送の判断)な場合は元の操作IDで照会し、未保存を確認するまで再実行しません。取消し後の旧報告や移動前の紐付けを再現しません。

### 照合したProtocolとの対応

照合版 `c0fc610e8a` には報告・取消し・受付専用の操作IDはありません。上記の操作では[外部送信とSecret検査](../../requirements/12-acceptance-scenarios.md#ac-21-外部送信とsecret検査)の条件を維持し、報告やIssueに顧客のArtifactを添付しません。

### 報告に関する未決事項

[第2フェーズの判断事項](../../implementation-tasks/PHASE_2.md#判断が残る項目)に沿い、DB・API担当が移行前に保存形式と入出力の互換性を確認します。顧客情報の混入を防ぐ追加策は、検証用データで混入条件を確かめた後に製品責任者が判断します。存続するプロジェクトの復元後に収集を保留する案は判断者も未指定で、製品・運用責任者を確認先の候補とします。どちらも[未決](../../requirements/13-decisions.md#22-設計と公開の前に確認する事項)で、実装条件には含めません。

**参照** [UI-23](../ui/README.md#ui-23-awopへの報告と取消し)・[UI-24](../ui/README.md#ui-24-お問い合わせと本体の改善) ｜ [受付と紐付け](../database/README.md#論理er図-報告とお問い合わせ) ｜ [報告の取消しと受付が重なった場合](../sequence/README.md#報告の取消しと受付が重なった場合)・[お問い合わせを本体の改善に結び付ける](../sequence/README.md#お問い合わせをawopの改善に結び付ける) ｜ [取消しと受付](../../requirements/16-awop-feedback.md#242-取消しと受付) ｜ [AC-33](../../requirements/12-acceptance-scenarios.md#ac-33-報告の取消しと受付)

## 操作設計 削除保留と復元対象

現在の管理者がWebで意思と正式名を確認します。ブラウザで操作を無効にするだけで終わらず、Control Planeでも現在の状態を照合します。

| 操作 | 入力と前提条件 | 応答と失敗時の扱い |
| --- | --- | --- |
| 削除を要求 | 対象、本人、管理権限、正式名の完全一致と削除条件を確認。 | 条件を満たさなければ状態を変えず拒否。保留と取り違えない。 |
| 保留を表示 | プロジェクトを開く際に参加者の閲覧権限を確認して現在の状態と保留理由を返す。 | メニューは名前のみ。別端末から直接開いても各画面の上部に状態と理由を示す。 |
| 再試行 | 現在の管理者が対象を指定。元の削除条件、実際の削除状態と記録を再照合。 | 未確認のまま成功にしない。顧客は運営へ対応を申請できる。新しい上位権限は付与しない。 |
| 完了と復元 | 台帳とDBを照合して完了を知らせる。復元では対象世代以後の削除も確認。 | 削除済みの対象を戻さない。復元前の認証情報や未確定の実行結果は新しい処理に適用しない。 |

保留中も権限内で閲覧できます。依頼・チケットの作成、受領・実行、設定変更、改善解析、報告収集は止めます。運営に自動通知せず、顧客が対応を申請できます。

**本番の定期バックアップ失敗通知**　`GET /api/admin/backup-failure-notification` は、通知を読み出す前に毎回、サーバーに設定したAWOP開発プロジェクトのIDと本人の現在の所属を照合します。参加中の管理者・メンバー・閲覧者に、200で通知または `NONE` を返します。未参加の運用担当者、離脱した人、同名の別プロジェクトだけに参加する人には、通知の有無を明かさず403を返します。応答は `Cache-Control: no-store` とし、問い合わせの閲覧や復元・削除の権限は変えません。

### 照合したProtocolとの対応

関連する操作は[getProjectDeletionConfirmation](./operations.md#getprojectdeletionconfirmation)、[deleteProjectWithConfirmation](./operations.md#deleteprojectwithconfirmation)。操作ごとの定義は付録Bで確認できます。

照合版の削除確認は管理者専用です。参加者向けの照会で状態と理由を再取得できるようにします。削除を要求した端末のエラー表示だけに依存しません。

**参照** [UI-25](../ui/README.md#ui-25-プロジェクト削除の確認と保留) ｜ [削除と復元](../database/README.md#プロジェクトの削除と復元) ｜ [削除保留と管理者の再試行](../sequence/README.md#削除保留と管理者の再試行)・[削除前の保存世代から復元する](../sequence/README.md#削除前の保存世代から復元する) ｜ [Projectの削除保留](../../requirements/02-project-access.md#48-projectの削除保留) ｜ [AC-35](../../requirements/12-acceptance-scenarios.md#ac-35-削除保留とバックアップ) ｜ [AC-17](../../requirements/12-acceptance-scenarios.md#ac-17-backup復元後の旧実行拒否)

---

[データベース設計書](../database/README.md) ｜ [詳細設計の目次](../README.md) ｜ [シーケンス図](../sequence/README.md)
