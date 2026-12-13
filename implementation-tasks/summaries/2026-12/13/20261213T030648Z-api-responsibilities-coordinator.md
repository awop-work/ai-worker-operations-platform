# AWOPのAPI責務と通信負荷の調査

- Worker  coordinator
- Attempt  手動記録 (20261213T030648Z)
- Outcome  completed
- Execution Repository  spec
- Updated At  2026-12-13T03:06:48Z

## 実行結果

設計書の97操作を照合した。優先したいのは、Runnerメニューを閉じた後の定期取得を止めることと、相談の作成画面で不要な公開データを取得しないこと。前者はWeb内で対応できる。後者は本人用の読取範囲を指定できれば、一覧の取得を1回に保ったままDB処理と応答量を減らせる。

担当変更と受領の分離は第2リリースで決定済み。このほか、読み書きや操作主体の違いから3操作を分離候補とした。いずれも既存の呼び出し先を目的別に選ぶ方式で、分離自体による通信の増減は見込んでいない。

## 変更Path

`implementation-tasks/summaries/2026-12/13/20261213T030648Z-api-responsibilities-coordinator.md` に調査結果を記録した。製品コード、要件、API設計書、Protocolの変更はない。

## 検証

- 対象はローカルの ai-worker-operations-platform `2f672c75c74e`、awop-web `c2b946fe9c84`、awop-control-plane `82266bea7cca`、awop-runner `9e82198a9e48`、awop-protocol `b03170843ff7`。WebとControl Planeはdevelop、RunnerとProtocolはmainを参照した。仕様の基準は `detailed-design/api/operations.md` と `requirements/`。所有境界はADR 0008・0009に従った。
- Webのpackage.json、RunnerとControl PlaneのCargo.lockが固定するProtocolは `c0fc610e8a`。手元のProtocolとの `git diff --exit-code c0fc610e8a HEAD -- openapi schemas` は差分なし。Control Planeの `crates/awop-control-plane/contracts/operations.json` にあるOpenAPI 17ファイルのハッシュも一致した。
- 調査用に作成した `node catalog.mts` でBrowserとRunnerのOpenAPI参照を解決し、設計書と操作ID・メソッド・パスを照合した。67件と31件から共通の登録コード発行を1件引いた97件が一致した。GET 35、POST 52、PATCH 4、DELETE 6。POSTには照会も含む。`node routes.mts` でControl Planeの `http.rs:200–235` が参照する操作定義と同カタログの98件が一致した。差の1件は下記に分けた。
- 一時検証用の `node probe.mts` と `node polling.mts` で、WebのAPIクライアント、画面の処理、既存のテストデータ、`tests/project-dashboard/render-react-shim.ts` を使用した。API応答またはfetchを置き換え、時計を進めた。依頼・Runnerの定期取得はAPIメソッドを計数し、設定・判断待ち・統合確認にはクライアントの実装を用いた。対象経路の呼び出し数・条件の検査と `tsc --noEmit` は成功した。
- 全操作について契約を確認し、下記の候補は実装も追跡した。画面全体のブラウザ試験、実DBや稼働環境への接続、実回線の速度・圧縮率・CPU負荷の測定は行っていない。回数は対象処理のみで、初回表示の共通枠、無関係な取得、再試行を含めない。

## Findings

### 通信とDB負荷

定期取得は初回分を除き、即時に成功する応答で状態を固定した後の仮想60秒間を数えた。実際の待ち時間やタイマーの抑制で回数は変わる。利用者が見ていない時の処理、件数に比例する処理、重複する取得を優先した。

| 優先 | 対象 | 確認した動き | 改善案 |
| --- | --- | --- | --- |
| 1 | Runnerの状態 | サブメニューを一度開いてから閉じると、1台で12回、3台で36回。開く前の初回描画で0回、画面を破棄した後の5秒間も0回 | メニューとサブメニューの両方が見える間だけ5秒ごとに確認。再表示時はすぐ取得し、古い応答を捨てる |
| 2 | 相談の作成・一覧 | 新規タブでも本人確認後に一覧を取得。承認済み100件と本人の未承認1件を与えると、表示用の抽出結果は未承認の1件だけ | 本人の未承認分に限定できる読取を用意。公開一覧は保つ。新規タブで一覧が必要になる時点も見直す |
| 3 | 依頼詳細 | 相談中は依頼と会話で計60回。承認後は計画を含めて計90回。計画の準備完了後も同数。取下げ後は0回 | 返信待ち・計画作成中など変化の見込める間は追跡し、安定時は頻度を下げる。再表示時の即時取得、権限失効と再承認の検知を維持 |
| 4 | 手動の統合確認 | 送信前にチケットと版を取得し、送信後に子と親で同じチケットを再取得。成功経路でGET 4回とPOST 1回 | 送信前の検証を維持し、送信後の1回を親子で共有する。対象部分は5回から4回へ |
| 5 | 自動化設定 | 設定の初読込で4件を並行開始し、閲覧権限が返った後に2件を開始。設定1項目の保存でもPATCH 1回とGET 6回 | 保存後に該当設定と必要な権限を再確認。無関係な招待・メンバーの読取を外す。版競合時の再取得を残す |
| 6 | 判断待ち一覧 | 空ならGET 1回。1件でも10件でも、表示名などを補うためダッシュボードを追加取得して計2回 | 閲覧できる範囲で承認者・担当者の表示名とチケット名を一覧に含める。名前が取れなくても判断は可能にする。対象部分は2回から1回へ |

### 根拠と制約

以下のWebは `awop-web/src/app/`、CPは `awop-control-plane/crates/awop-control-plane/src/`、Runnerは `awop-runner/crates/awop-runner/src/` を基準とする。行番号は上記の版を指す。

1. Web `current-user/CurrentUserMenu.tsx:89–97,149–157,246–263` は開いた後の子を残す。親も `current-user/CurrentUser.tsx:257–273` で非表示にする。子の `current-user/RunnerAvailabilityControl.tsx:75–130` は台数分のタイマーを持つ。AWOP-09-19-C19-R11の表示中5秒間隔、停止・再開時の再確認を維持する。製品のRunnerのHeartbeatは別処理。
2. Webの共通枠 `project-shell-data.tsx:111–123` と相談画面 `request-center/request-center.tsx:227–294` は初回にそれぞれ本人を照会する。相談一覧の取得と表示条件は `request-center/request-center.tsx:256–294`、`request-center/request-center-api.ts:335–351`、`request-center/request-center-logic.ts:23–52`。CP `browser_requests.rs:453–486` は公開一覧の各正常行で契約版、対象リポジトリ、承認、公開可能な根拠を順に読む。最初の2件は `vendor/workflow/awop-workflow/src/request_contract/read.rs:77–123`、後の2件は同ライブラリの `request_approval.rs:201–215` とCP `browser_requests.rs:405–424`。承認済み100件が全件正常なら、ループ内だけで400回の追加SELECTとなる。これはコードからの計算。AWOP-03-07の公開一覧とAWOP-09-23-C0の「作成途中の相談」の閲覧範囲を保つ。
3. Web `request-contract-approval.tsx:533–636,659–704`、`request-contract-approval-logic.ts:317–337`。依頼と会話を並列で読み、計画は別タイマー。各処理の終了から2秒後に再取得する。`requirements/03-request-contract.md:98–100,138–148` に従い、会話は承認後も本人限定。公開一覧への統合は避ける。
4. Web `project-dashboard/project-dashboard.tsx:1545–1558,1577–1595,2061–2075,2114–2115,2154–2159` と `project-dashboard/project-dashboard-api.ts:1274–1305,1372–1374`。親の再取得関数を確認パネルに渡して呼び出し順を検証した。CP `browser_dashboard.rs:330–343,390–405,462–480` はチケット1件の表示でもプロジェクトの全チケット行を取得してから1件を選ぶ。依存と待機順の算出に要る情報を残した絞り込みを検討する。
5. Web `project-settings/project-settings-api.ts:1095–1134,1335–1374,1506–1518`、`project-settings/project-settings.tsx:1269–1295`。権限3件は閲覧・設定管理・メンバー管理。ナビゲーションの確認を同時に呼ぶと設定管理だけが重なり、設定読込と合わせ7件となる。画面とナビゲーションで認可の扱いが違うため、権限結果の無期限な使い回しは避ける。リポジトリの情報を使う `project-dashboard/project-dashboard.tsx:954–988` と `request-contract-approval-api.ts:897–901` も同じ設定全体を取得する。AWOP-09-19-C9は保存後と競合時の再取得を求める。
6. Web `human-gates/human-gates-api.ts:420–464`。ダッシュボードのチケット数を1・10・100件にした場合のテストデータは、それぞれ1,178・9,226・89,868バイトの非圧縮JSON。通信量の実測値ではない。ダッシュボードだけ失敗しても一覧が残ることを確認した。

### どの操作を分けるか

| 項目 | 現行の処理 | 判定と理由 |
| --- | --- | --- |
| 60 担当者変更 | 本人指定で受領も行う。現行の要求にはRunner IDがなく、条件を満たす候補が複数なら拒否 | **決定済み**。他者への割当・解除と本人受領を別APIにする。本人受領はRunner IDを伴う1回の要求で、必要な自己割当・受領・実行先を同時に確定 |
| 87 Runnerからの相談 | 同じPOSTで先頭の `result` が `1` の場合に結果を読み、その他は送信として扱う | **分離候補**。照会条件の欠落で書込み側に進み得る。照会を独立させ、本人・対象・実行世代と操作IDの照合を保つ。重複実行が起きた事実は確認していない |
| 73 Runnerとリポジトリの紐付け | 候補取得と参照用ID取得は読取。許可処理は2種類の紐付けを保存 | **分離候補**。許可の書込みを照会から独立させる。Runnerをプロジェクトとリポジトリに紐付ける2つの更新は同時に確定 |
| 35 メンバー権限 | 基本ロール、追加ロール、本人脱退を1つのPATCHで受ける。本人脱退だけは対象がログイン本人 | **分離候補**。本人脱退と管理者による変更で操作主体と条件が異なる。現行Webの設定APIには2種類のロール変更を確認。本人脱退の画面追加は要件範囲外 |

- 60 は `requirements/06-task-assignment.md:35–37,129` と `detailed-design/api/README.md:45–69`。現行はProtocol `schemas/browser/task.schema.json:89–114`、Web `project-dashboard/task-assignee-api.ts:170–171`、CP `browser_assignment_change.rs:75–104` と `vendor/workflow/awop-workflow/src/web_receipt.rs:168–178`。受領専用の新APIは照合版の97操作に含まれない。
- 87 はRunner `transport/conversation.rs:34–35`、`runtime/conversation_cli.rs:145–146,388–440` とCP `runner_conversation_context.rs:420–490`。送信後の照会でもコマンド本体を組み立てる。待機応答では抜け、結果待ちでは原則1秒間隔、全体に90秒の期限がある。既存の `/conversation/results` は結果を届ける側の別名で、照会用ではない。
- 73 はRunner `transport/cli_task_read.rs:251–276`、`runtime/app.rs:235–267`、CP `runner_repository_setup.rs:103–119,170–187` と `vendor/project-access/awop-project-access/src/bindings/repository.rs:279–337`。35 はCP `browser_role_mutations.rs:115–159,170–199`、Web `project-settings/project-settings-api.ts:1406–1427`、`requirements/02-project-access.md:134`。
- 39・40 はCP `browser_baseline_draft.rs:255–287`、85・86 はCP `runner_session.rs:206–213` でそれぞれ同じ処理に到達する。二重送信を示すものではない。既存クライアントを確認せずに旧経路を削除しない。
- 77 はCP `runner_task_liveness.rs:119–134,170–193` で6種類のメッセージを受ける。Heartbeatと実行結果に別のDB処理枠を使う。78 はCP `runner_task_receipt.rs:151–193` で再送を先に判定し、新規と再開を分ける。どちらも一律にAPIを増やす根拠は薄い。

### 設計書の集計外で確認した1件

`POST /api/runner/v1/finalizer/recovery` は再接続後の状態を観測する。Git操作を再実行しない。Protocolの `openapi/runner-finalizer.yaml:122–135` に定義があり、`openapi/runner.yaml` からの参照はなく、`spec/rules/runner-finalizer.md:30–41` は提案扱い。CP `runner_session.rs:203` に経路があり、Runner `runtime/recovery_session.rs:245,304` から `transport/production.rs:569–578` を経て呼ばれる。設計書の97件は両OpenAPI入口から数えた値として正しい。実装側との位置付けを確認したい。

## Follow-up

1. Web単独で対応できるRunnerメニューの非表示時停止と統合確認の重複解消を先に検証する。メニュー再表示時の再取得、古い応答の破棄、取得に失敗した場合の復帰、統合確認の版競合を確認する。
2. 本人の相談一覧、依頼詳細、設定、判断待ちの最適化は別々に検討する。実データに近い件数の隔離環境でHTTP回数、圧縮後サイズ、DB照会回数、応答時間を条件別に測る。公開範囲や最新性を維持する。
3. 分離する場合はProtocol、Control Plane、該当クライアントの互換性を確認する。今回の候補は設計提案の段階にある。

## 付録 97操作の一次判定

各行は主な判断を一つ掲載した。「維持」は今回の目的に照らして分割を優先する根拠が見当たらなかった操作。「内部で区別」は入力や状態に応じた検証と処理の分岐を保つもの。「取得改善」は同じ画面の複数の操作を含むため、件数は独立した不具合の数を表さない。

分離決定 1件、分離候補 3件、取得改善 14件、内部で区別 7件、同等経路 4件、維持 68件。

<details>
<summary>操作ID、判断理由、定義箇所を表示</summary>

設計書の順に掲載。定義箇所の左はProtocolの `openapi/` 配下のYAML、右はCPのRustファイル。数値は各ファイルの行番号を示す。

### 認証と稼働確認

| 項番 | 操作 | 判定 | 判断理由 | Protocol / CP |
| --- | --- | --- | --- | --- |
| 1 | GET `completeGithubAuth` | 維持 | 認証応答の検証とログイン確定 | browser-auth.yaml:57 / oauth.rs:28 |
| 2 | GET `startGithubAuth` | 維持 | 認証の開始。戻り先の処理と分離済み | browser-auth.yaml:11 / oauth.rs:28 |
| 3 | POST `logout` | 維持 | セッションの終了 | browser-auth.yaml:141 / browser.rs:32 |
| 4 | GET `getCurrentUser` | 取得改善 | 共通枠と相談作成画面で本人を個別取得。再利用は同じセッション内に限定 | browser-auth.yaml:208 / browser.rs:27 |
| 5 | DELETE `removeRunnerRegistration` | 維持 | 本人によるRunner登録解除 | browser-auth.yaml:773 / browser.rs:29 |
| 6 | GET `getRunnerAvailability` | 取得改善 | 1台ずつ5秒ごとに取得。メニュー非表示中にも継続 | browser-auth.yaml:299 / browser.rs:31 |
| 7 | POST `changeRunnerAvailability` | 維持 | 停止と再開は同じ受領設定を版付きで変更 | browser-auth.yaml:518 / browser.rs:30 |
| 8 | POST `recordSessionActivity` | 維持 | セッションの活動を記録 | browser-auth.yaml:944 / browser.rs:33 |
| 9 | GET `getHttpHealth` | 維持 | 稼働確認 | browser-auth.yaml:1082 / http.rs:25 |

### 招待

| 項番 | 操作 | 判定 | 判断理由 | Protocol / CP |
| --- | --- | --- | --- | --- |
| 10 | GET `readInviteToken` | 維持 | 招待の内容確認 | browser-invites.yaml:11 / browser_invites.rs:33 |
| 11 | POST `acceptInvite` | 維持 | 招待の受諾。参加確定と一体で扱う | browser-invites.yaml:139 / browser_invites.rs:35 |
| 12 | POST `sendInviteConfirmationCode` | 維持 | 確認コードの送信を明示 | browser-invites.yaml:361 / browser_invites.rs:37 |
| 13 | POST `declineInvite` | 維持 | 招待の辞退 | browser-invites.yaml:552 / browser_invites.rs:34 |
| 14 | GET `listProjectInvites` | 取得改善 | 設定保存後にも招待一覧を再取得。招待に影響しない更新では省く候補 | browser-invites.yaml:762 / browser_invites.rs:30 |
| 15 | POST `issueProjectInvite` | 維持 | 招待発行 | browser-invites.yaml:891 / browser_invites.rs:36 |
| 16 | GET `readProjectInvite` | 維持 | 指定した招待の詳細 | browser-invites.yaml:1081 / browser_invites.rs:31 |
| 17 | DELETE `revokeProjectInvite` | 維持 | 招待の取消 | browser-invites.yaml:1219 / browser_invites.rs:32 |

### プロジェクト管理

| 項番 | 操作 | 判定 | 判断理由 | Protocol / CP |
| --- | --- | --- | --- | --- |
| 18 | GET `listProjects` | 維持 | 本人が参加するプロジェクトの一覧 | browser-project.yaml:8 / browser.rs:28 |
| 19 | POST `createProject` | 維持 | プロジェクト作成 | browser-project.yaml:63 / browser_project_create.rs:23 |
| 20 | GET `getProjectDeletionConfirmation` | 維持 | 削除前の確認情報。一般参加者向けの状態表示には転用しない | browser-project.yaml:177 / browser_deletion.rs:28 |
| 21 | DELETE `deleteProjectWithConfirmation` | 維持 | 版と対象名を検証した削除要求 | browser-project.yaml:246 / browser_deletion.rs:29 |
| 22 | GET `readProjectSettings` | 取得改善 | 設定全体を取得。ダッシュボードのリポジトリ有無や契約の名称表示には情報が多い | browser-project.yaml:389 / browser_runner_settings.rs:27 |
| 23 | POST `registerProjectRepository` | 維持 | リポジトリを確認して連携 | browser-project.yaml:566 / browser_runner_settings.rs:30 |
| 24 | PATCH `changeProjectAutomationSetting` | 取得改善 | 自動化設定1項目の保存。成功後に6件を再読込 | browser-project.yaml:457 / browser_runner_settings.rs:28 |
| 25 | DELETE `unregisterProjectRepository` | 維持 | 対象リポジトリの連携解除 | browser-project.yaml:676 / browser_runner_settings.rs:29 |
| 26 | GET `readPersonalProjectRunners` | 維持 | 本人のRunner一覧。各Runnerの最新状態とは鮮度が異なる | browser-project.yaml:808 / browser_runner_settings.rs:26 |

### メンバーと権限

| 項番 | 操作 | 判定 | 判断理由 | Protocol / CP |
| --- | --- | --- | --- | --- |
| 27 | GET `listProjectAuditEvents` | 維持 | 監査イベント一覧 | browser-access.yaml:14 / browser_audit.rs:24 |
| 28 | GET `readProjectAuditEvent` | 維持 | イベント詳細は選択時に取得できる | browser-access.yaml:168 / browser_audit.rs:24 |
| 29 | GET `listProjectMembers` | 取得改善 | メンバー一覧。自動化設定の保存後にも再取得 | browser-access.yaml:260 / browser_members.rs:21 |
| 30 | DELETE `removeProjectParticipant` | 維持 | 管理者による参加者削除。本人脱退とは対象が違う | browser-access.yaml:328 / browser_members.rs:23 |
| 31 | GET `listProjectParticipantRemovalSnapshots` | 維持 | 削除前の対象と版の確認 | browser-access.yaml:463 / browser_members.rs:22 |
| 32 | GET `readProjectRepositoryRunnerBinding` | 維持 | リポジトリとRunnerの許可状態 | browser-access.yaml:538 / browser_runner_bindings.rs:21 |
| 33 | POST `mutateProjectRepositoryRunnerBinding` | 維持 | 許可と取消は同じ関係の変更。取消の版確認を残す | browser-access.yaml:634 / browser_runner_bindings.rs:21 |
| 34 | GET `readProjectRolePermission` | 取得改善 | 1権限ずつ照会。設定本文で3件、共通枠でも管理権限を確認 | browser-access.yaml:750 / browser_roles.rs:20 |
| 35 | PATCH `changeProjectRoleMembership` | 分離候補 | 基本ロール・追加ロールの変更と本人脱退で、操作者と許可条件が異なる | browser-access.yaml:825 / browser_roles.rs:22 |
| 36 | GET `listProjectAdditionalRoleAssignments` | 維持 | 追加ロール割当一覧 | browser-access.yaml:947 / browser_roles.rs:21 |

### 構成マップ

| 項番 | 操作 | 判定 | 判断理由 | Protocol / CP |
| --- | --- | --- | --- | --- |
| 37 | GET `readBaselineAnalysisSetup` | 維持 | 再解析の準備情報。モーダル表示中は選択中Runnerの状態も取得 | browser-map.yaml:14 / browser_baseline_analysis.rs:29 |
| 38 | POST `startBaselineAnalysis` | 維持 | 初期解析の開始 | browser-map.yaml:98 / browser_baseline_analysis.rs:29 |
| 39 | GET `readBaselineDraftByQuery` | 同等経路 | クエリのdraftIdで取得。40と同じ読取処理 | browser-map.yaml:227 / browser_baseline_draft.rs:24 |
| 40 | GET `readBaselineDraft` | 同等経路 | パスのdraftIdで取得。39との互換性を確認してから整理 | browser-map.yaml:351 / browser_baseline_draft.rs:25 |
| 41 | POST `transitionBaselineDraft` | 内部で区別 | 下書きの提出と確定。権限と遷移を別々に検証 | browser-map.yaml:586 / browser_baseline_draft.rs:30 |
| 42 | PATCH `editBaselineDraft` | 維持 | 版を指定した下書き編集 | browser-map.yaml:457 / browser_baseline_draft.rs:26 |
| 43 | GET `readProjectMap` | 維持 | 表示中の構成マップを取得。進捗の更新条件を保持 | browser-map.yaml:722 / browser_maps.rs:18 |

### ダッシュボード

| 項番 | 操作 | 判定 | 判断理由 | Protocol / CP |
| --- | --- | --- | --- | --- |
| 44 | GET `getProjectDashboard` | 取得改善 | 判断待ち一覧の名前補完に全体を取得。チケット一覧も利用 | browser-dashboard.yaml:11 / browser_dashboard.rs:41 |
| 45 | GET `listHumanGates` | 取得改善 | 判断対象のチケット名・人名が足りず、非空時に44を追加取得 | browser-dashboard.yaml:34 / browser_gates.rs:21 |
| 46 | POST `decideHumanGate` | 維持 | 判断の選択肢は同じ承認対象の状態遷移 | browser-dashboard.yaml:64 / browser_gates.rs:22 |

### 依頼と契約

| 項番 | 操作 | 判定 | 判断理由 | Protocol / CP |
| --- | --- | --- | --- | --- |
| 47 | GET `listProjectRequests` | 取得改善 | 公開済みと本人の未承認分を同時取得。相談作成で公開分を使わない | browser-request.yaml:57 / browser_requests.rs:84 |
| 48 | POST `createProjectRequest` | 維持 | 依頼の作成。最初の発言は54、失敗時の続行先を保持 | browser-request.yaml:142 / browser_requests.rs:85 |
| 49 | GET `readProjectRequest` | 取得改善 | 依頼詳細で会話と並行して2秒後に再取得 | browser-request.yaml:290 / browser_requests.rs:86 |
| 50 | PATCH `transitionProjectRequest` | 維持 | 依頼の版付き状態遷移 | browser-request.yaml:358 / browser_requests.rs:87 |
| 51 | DELETE `withdrawProjectRequest` | 維持 | 依頼の取下げ。状態遷移から独立 | browser-request.yaml:487 / browser_requests.rs:88 |
| 52 | POST `approveProjectRequestContract` | 維持 | 依頼者による指定版の承認 | browser-request.yaml:628 / browser_requests.rs:98 |
| 53 | GET `readRequestConversation` | 取得改善 | 会話の定期取得。送信前の未回答確認と受付後の履歴確認は別目的 | browser-request.yaml:776 / browser_requests.rs:90 |
| 54 | POST `writeRequestConversationMessage` | 内部で区別 | 新規発言と保存済み発言の再送。再送時は発言行を追加しない | browser-request.yaml:844 / browser_requests.rs:106 |
| 55 | GET `getRequestImpactAnalysis` | 維持 | 保存済みの影響範囲の参照。解析を起動しない | browser-request.yaml:8 / browser_requests.rs:94 |
| 56 | GET `readRequestTaskPlan` | 取得改善 | 承認後は計画が準備済みでも定期取得 | browser-request.yaml:1003 / browser_requests.rs:89 |
| 57 | POST `requestTaskPlanRevision` | 維持 | 計画の見直し要求 | browser-request.yaml:1102 / browser_requests.rs:102 |

### チケットと判断

| 項番 | 操作 | 判定 | 判断理由 | Protocol / CP |
| --- | --- | --- | --- | --- |
| 58 | GET `getProjectTask` | 取得改善 | 統合確認後に親子で二重取得。サーバーは単票でも全チケット行を読む | browser-task.yaml:186 / browser_dashboard.rs:41 |
| 59 | GET `getTaskAssignment` | 維持 | 担当者候補・版・編集可否の読取 | browser-task.yaml:19 / browser_assignment.rs:19 |
| 60 | POST `changeTaskAssignment` | 分離決定 | 他者への割当・解除と本人の受領。第2リリースの分離決定あり | browser-task.yaml:37 / browser_assignment.rs:19 |
| 61 | GET `getTaskComments` | 維持 | コメント一覧の参照 | browser-task.yaml:92 / browser_comments.rs:20 |
| 62 | POST `createTaskComment` | 維持 | コメントの追加 | browser-task.yaml:113 / browser_comments.rs:21 |
| 63 | GET `getProjectTaskFinalizer` | 維持 | 最終処理の現在値と操作可否を確認 | browser-task.yaml:266 / browser_finalizer_read.rs:26 |
| 64 | POST `operateProjectTaskFinalizer` | 内部で区別 | Commit・Push・Draft PRの手順ごとに前提を検証。手順の安全条件を保つ | browser-task.yaml:375 / browser_finalizer_read.rs:26 |
| 65 | GET `readTaskIntegrationConfirmation` | 維持 | 統合確認の送信に使う最新の版を取得 | browser-task.yaml:543 / browser_integration_confirmation.rs:100 |
| 66 | POST `confirmTaskIntegration` | 維持 | 手動照合の送信。成功後の重複読取は58で整理 | browser-task.yaml:669 / browser_integration_confirmation.rs:100 |

### 登録と接続

| 項番 | 操作 | 判定 | 判断理由 | Protocol / CP |
| --- | --- | --- | --- | --- |
| 67 | POST `issueRunnerPairingCode` | 維持 | 登録コード発行。両仕様の共通操作 | runner-session.yaml:11 / runner_registration.rs:28 |
| 68 | POST `updateRunnerAvailability` | 内部で区別 | 初回設定と再接続時の状態調整。実行を許可する条件を混同しない | runner-session.yaml:168 / runner_session.rs:81 |
| 69 | POST `manageRunnerCredential` | 内部で区別 | 状態検査と認証情報の切替手順。操作ごとの入力条件を厳格に保つ | runner-session.yaml:89 / runner_session.rs:90 |
| 70 | POST `reauthenticateRunner` | 維持 | 再認証コードの交換 | runner-session.yaml:292 / runner_session.rs:89 |
| 71 | POST `issueRunnerReauthenticationCode` | 維持 | 再認証コードの発行 | runner-session.yaml:336 / runner_registration.rs:28 |
| 72 | POST `registerRunner` | 維持 | 登録コードの交換と登録確定 | runner-session.yaml:236 / runner_session.rs:88 |
| 73 | POST `manageRunnerRepositoryBinding` | 分離候補 | 候補・参照用の紐付け取得と、紐付けを保存する許可操作が同居 | runner-session.yaml:405 / runner_session.rs:80 |
| 74 | POST `connectRunnerSession` | 維持 | Runnerのセッション確立 | runner-session.yaml:133 / runner_session.rs:77 |
| 75 | POST `unregisterRunner` | 維持 | Runnerからの登録解除。Web側とは本人確認の手段が異なる | runner-session.yaml:204 / runner_session.rs:78 |

### 受領と実行

| 項番 | 操作 | 判定 | 判断理由 | Protocol / CP |
| --- | --- | --- | --- | --- |
| 76 | POST `claimRunnerTaskCommand` | 維持 | 実行コマンドの引取り。本人のチケット受領と区別 | runner-task.yaml:78 / runner_session.rs:94 |
| 77 | POST `receiveRunnerTaskMessage` | 内部で区別 | 6種類のメッセージを受信。生存確認と結果の処理枠は既に分離 | runner-task.yaml:145 / runner_session.rs:102 |
| 78 | POST `claimRunnerCliTask` | 内部で区別 | 新規受領と再開。再開は直前の実行IDが必要。再送判定は共有 | runner-task.yaml:210 / runner_session.rs:93 |
| 79 | POST `answerRunnerCliTaskDecision` | 維持 | Runnerから判断を回答 | runner-task.yaml:267 / runner_session.rs:95 |
| 80 | POST `checkRunnerTaskLease` | 維持 | 実行権の有効性を確認。更新処理と混ぜない | runner-task.yaml:8 / runner_session.rs:79 |
| 81 | POST `readRunnerCliTask` | 維持 | Runner経由のチケット照会。受領とは独立 | runner-task.yaml:324 / runner_session.rs:92 |

### 相談と計画

| 項番 | 操作 | 判定 | 判断理由 | Protocol / CP |
| --- | --- | --- | --- | --- |
| 82 | POST `decideRunnerCliConversationApproval` | 維持 | 相談から承認判断を提出 | runner-conversation.yaml:419 / runner_session.rs:99 |
| 83 | POST `claimRunnerConversation` | 維持 | 相談用の実行コマンド引取り | runner-conversation.yaml:8 / runner_session.rs:82 |
| 84 | POST `readRunnerCliConversationContext` | 維持 | 相談の継続に必要な内容を取得 | runner-conversation.yaml:330 / runner_session.rs:96 |
| 85 | POST `deliverRunnerConversation` | 同等経路 | 相談結果の配送。86と同じサーバー処理 | runner-conversation.yaml:97 / runner_session.rs:100 |
| 86 | POST `acceptRunnerConversationResult` | 同等経路 | 85の別経路。送信済みの相談の結果照会には使わない | runner-conversation.yaml:120 / runner_session.rs:101 |
| 87 | POST `sendRunnerCliConversationMessage` | 分離候補 | 発言送信と結果照会をクエリで切替。照会でもコマンド本体を再送 | runner-conversation.yaml:143 / runner_session.rs:98 |
| 88 | POST `startRunnerCliConversation` | 維持 | 相談を開始 | runner-conversation.yaml:241 / runner_session.rs:97 |

### 最終処理と中止

| 項番 | 操作 | 判定 | 判断理由 | Protocol / CP |
| --- | --- | --- | --- | --- |
| 89 | POST `runAcceptedVerificationFinalizer` | 維持 | 検証を通過した処理の開始 | runner-finalizer.yaml:11 / runner_session.rs:103 |
| 90 | POST `claimRunnerFinalizer` | 維持 | 最終処理コマンドの引取り | runner-finalizer.yaml:145 / runner_session.rs:104 |
| 91 | POST `deliverRunnerFinalizer` | 維持 | 最終処理の実行結果の返却 | runner-finalizer.yaml:202 / runner_session.rs:105 |
| 92 | POST `claimRunnerRemoteCancel` | 維持 | 中止コマンドの引取り | runner-finalizer.yaml:259 / runner_session.rs:86 |
| 93 | POST `confirmRunnerRemoteRevertIntegration` | 維持 | 変更を取り消した後の統合確認 | runner-finalizer.yaml:304 / runner_session.rs:91 |
| 94 | POST `acceptRunnerRemoteCancelResult` | 維持 | 中止処理の結果を返却 | runner-finalizer.yaml:355 / runner_session.rs:87 |

### 初期解析

| 項番 | 操作 | 判定 | 判断理由 | Protocol / CP |
| --- | --- | --- | --- | --- |
| 95 | POST `claimRunnerInitialAnalysis` | 維持 | 初期解析コマンドの引取り | runner-analysis.yaml:11 / runner_session.rs:84 |
| 96 | POST `sendRunnerInitialAnalysisMessage` | 維持 | 初期解析結果または変更案を結果として返却 | runner-analysis.yaml:41 / runner_session.rs:85 |
| 97 | POST `reportRunnerInitialAnalysisProgress` | 維持 | 解析中の進捗報告。確定結果とは鮮度が異なる | runner-analysis.yaml:69 / runner_session.rs:83 |

</details>
