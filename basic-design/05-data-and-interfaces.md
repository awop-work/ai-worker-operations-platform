# 05 データとインターフェース

**第1部 システム設計** ｜ [目次](./README.md)

## ソフトウェアの分担と実行権限

Control Planeの中で、権限管理、マップ管理、作業の進行を別々の業務ライブラリが担当します。リポジトリは分かれていますが、一つのサーバープロセスと一つのPostgreSQLを使います。

| 担当 | 主な処理 | 判断の境界 |
| --- | --- | --- |
| Project Access | 参加者、役割、招待、リポジトリとRunnerの対応付け | 誰がどのプロジェクトを操作できるかを判定する |
| Repository Map | 解析の下書き、確定版、増分更新 | どのコミットの構成と影響を参照するかを管理する |
| Workflow | 依頼、実行計画、受領、競合、承認待ち、結果確定 | どの条件で作業を進められるかを判定する |
| Control Plane本体 | API、認証、記録の保存、複数領域の調整 | マップ公開と関連する作業の更新などを一つのトランザクションで確定する |

### Runner上で動くAI

依頼の準備は依頼者のRunnerで進めます。担当者が決まった後の計画見直しは担当者のRunnerで行います。調査結果を受領前の実装に反映するときは、調査を実行したRunnerが更新案を返します。

調査担当は読み取り専用で根拠を集め、実装担当は許可した範囲だけを変更し、評価担当は読み取り専用で成果を確認します。担当同士で次の実行を直接開始せず、追加作業はRun Controllerの判定を経ます。

### 専門的な確認手順

Runnerは作業に応じて、データの互換性やセキュリティに関する確認手順を追加します。専門的な確認を加えても、各担当の書き込み権限は変わりません。

第2リリースでは、Codex CLIとClaude Codeの調査・実装・評価でDatabase、Security、Architecture、Impact、API、Testingを使います。主分野を優先し、該当しない場合は通常手順（`general`）を使います。運営は実際のCLI、モデル、工程、適用した全分野、選択理由の定型コードを実行結果と対応付けます。人間の担当者情報は含めず、分析用の情報を顧客リポジトリに書き込みません。

**参照** [業務ライブラリの責務](../decisions/0009-control-plane-crate-ownership.md) ｜ [専門性](../requirements/04-workflow.md#711-工程ごとの専門性) ｜ [AC-19](../requirements/12-acceptance-scenarios.md#ac-19-supervisorの実行先)、[AC-27](../requirements/12-acceptance-scenarios.md#ac-27-専門性と実行権限)

## 依頼、契約、チケット、実行の関係

依頼は利用者が達成したいことを表し、契約の版はその時点で合意した範囲を表します。チケットごとに結果を追えるように、作業の識別子と一度の実行（Execution）の識別子を分けます。

![プロジェクトには参加者と役割、リポジトリとマップの版、依頼が紐づきます。依頼者が承認した契約の版からチケットを作り、人の判断と履歴を残します。実行ごとにRunnerと接続セッション、結果、検証の根拠を記録します。](./diagrams/05-data-model.svg)

### 保持する関係と更新の条件

| 関係 | 保つ条件 |
| --- | --- |
| 利用者とプロジェクト | 参加記録に役割を持つ。サーバーは認証済みの本人と所属を毎回確認する。外れたプロジェクトの実行は安全に止め、他の所属は維持する |
| プロジェクトとリポジトリ | 同じリポジトリは同時に1プロジェクトだけに所属。URL形式や基準ブランチの違いでは別物にしない |
| 依頼と契約の版 | 承認者、判断、日時を版に紐づける。承認済みの版は上書きせず、変更時に新しい版を作る |
| 契約とチケット | 複数の調査・実装に分けられる。依存先を記録し、グループ内でも1件ずつ受領する |
| チケットと実行 | 未実行なら0件。再開のたびに実行を追加し、元の実行と検証記録を残す |

この図は業務上の関係を示します。物理テーブルと制約を確認する場合は、対象のControl Planeに同梱されたマイグレーションSQLを参照します。

**参照** [プロジェクトの分離](../requirements/02-project-access.md#45-project-scopeの強制) ｜ [データ単位](../requirements/03-request-contract.md#5-用語とデータ単位) ｜ [DB定義の確認先](../detailed-design/database/table-definition-evidence.md) ｜ [AC-23](../requirements/12-acceptance-scenarios.md#ac-23-project-repository所有と公平な負荷境界)

## Protocolの構成とバージョン管理

**通信契約**は、送信側がどの項目をどんな形式で渡し、受信側が何を検証するかを定めます。第2リリースでは、Protocolの共通定義にOpenAPIとJSON Schemaを使い、RustとTypeScriptの双方で同じ制約を検査します。

### 3つの定義と利用先

`awop-protocol` では、通信契約を次の3つに分けて管理します。

| 定義 | 利用するアプリケーション | 定義する内容の例 |
| --- | --- | --- |
| `common` | Web、Control Plane、Local Runner | メッセージに共通する項目、識別子、エラーの表し方 |
| `browser-api` | WebとControl Plane | ブラウザからチケットを受領する要求と、確定した担当者や状態を返す応答 |
| `runner-api` | Local RunnerとControl Plane | 実行指示、稼働状況の通知、操作IDを添えた実行結果 |

### APIの版を分ける理由

WebとControl Planeは同じ時期に更新できます。Local Runnerの更新時期は利用者の端末ごとに異なるため、サーバーの更新後も複数の版のRunnerが接続する可能性があります。

このため、ブラウザ向けAPIとRunner向けAPIは別々に版を管理します。各アプリケーションが参照するProtocolの版は、コミットIDか、変更できないリリースタグで固定します。

> 手動のGit操作や進行状況を返すAPIの詳細な項目と移行方法は未決です。

**参照** [第1章 AWOPを構成する4つの要素](./01-overview.md#awopを構成する4つの要素) ｜ [実装の前提](../requirements/10-deployment-and-quality.md#172-実装上の前提) ｜ [内部API](../requirements/09-interface-and-artifacts.md#151-内部api) ｜ [ADR 0008 通信契約の版](../decisions/0008-decoupled-application-and-repository-boundaries.md#protocol-version境界) ｜ [Protocolの責務](../detailed-design/architecture/system-architecture.md#awop-protocol)

## 受領処理と通信の契約

Protocolは担当者変更と本人の受領を別のAPIで扱います。他の人への割当と解除には担当者変更APIを使います。未割当でも自分の担当でも、本人が引き受けるときはWebがRunner IDを添えて受領専用APIを1回呼びます。Control Planeが受領条件を確認します。

![利用者がWebで対象チケットを選び、受領APIにRunner IDを送ります。Control Planeが本人・権限・依存・競合・空き枠を再確認し、担当と実行枠、変更範囲を確保してWebに担当と状態を返します。本人のRunnerに操作ID付きで実行を指示し、返された操作ID、結果、検証の根拠を有効な実行と照合して状態を確定します。](./diagrams/05-claim-sequence.svg)

### 受領をまとめて確定する理由

担当者との対応（Claim）、実行枠の使用権（Lease）、未統合の変更範囲の予約（Change Reservation）は目的が異なります。受領に必要な記録を同じトランザクションで確定し、競合や容量超過のときは一部だけを残しません。

### 再送とエラー

- Runnerは同じ操作IDで同じ内容を受け取ったら、保存済みの結果を返します。同じIDで内容が違えば拒否します。期限切れの実行や復元前の結果は適用しません。
- ドラフトPR作成後に応答が途切れたら、リポジトリ、ブランチ、コミットと既存のPRを照合し、結果だけを再送します。
- DBが一時的に使えない場合、保存失敗が確定した場合、保存結果が不明な場合を区別します。結果が不明なら、保存状況が分かるまで同じ操作を繰り返しません。監査記録だけの保存失敗でGit操作の成否を変えず、架空の監査IDも返しません。

**参照** [内部API](../requirements/09-interface-and-artifacts.md#151-内部api) ｜ [監査](../requirements/09-interface-and-artifacts.md#165-git操作の監査と保存失敗) ｜ [AC-03](../requirements/12-acceptance-scenarios.md#ac-03-二重受領の防止)、[AC-37](../requirements/12-acceptance-scenarios.md#ac-37-git操作の再送と監査)

## 保存場所と外部サービスに渡す情報

サーバーにはチームが作業を引き継ぐための記録を集めます。リポジトリの複製や実行中の作業ツリーは利用者の端末に残します。

| 経路 | 扱うデータと制限 |
| --- | --- |
| WebとControl Plane | セッションCookieで本人を確認。承認済み契約、状態、共有された成果物を権限に応じて返す |
| RunnerとControl Plane | 登録済みRunnerの認証と本人の操作を照合。実行指示、生存確認、構造化した結果、監査に必要な情報を送受信する |
| Control PlaneとGitHub | 本人確認と連携時の権限確認。利用者の認証情報はログイン中だけ暗号化して保持する |
| RunnerとGitHub | 担当者のローカル認証でPushとドラフトPR作成を行う。本人と一致しない場合はその操作を停止する |
| RunnerとAIサービス | 必要な契約、ファイルまたはコード断片、テスト結果の抜粋を扱う。リポジトリ全体や認証情報、未加工ログは送らない |
| メール配信 | 招待先と招待・確認に必要な情報、または運営向けの障害通知。プロジェクト名や業務データを含めない |

### 成果物の共有と保持

検証結果や判断根拠は構造化して共有します。コードやログの抜粋、画面の画像は本人が内容を確認して共有します。Runnerは送信前に機密情報を検査し、疑いがある場合や検査できない場合は端末に隔離します。完全な差分やAIとの未加工のやり取りは自動送信しません。

容量はプロジェクト合計1 GiB、構造化成果物1件1 MiB、確認済み添付1件25 MiBです。容量不足で必須の記録を保存できない場合、チケットは完了できません。関連作業が終わり有効な参照もなくなった時点から60日で添付を削除予定にし、90日目に再確認します。参照が戻れば予定を解除し、削除後も識別情報と監査記録を残します。

**参照** [認証情報](../requirements/02-project-access.md#47-github-appとセッション) ｜ [AIへの入力](../requirements/09-interface-and-artifacts.md#154-ai-cli) ｜ [成果物](../requirements/09-interface-and-artifacts.md#163-artifactの内容) ｜ [AC-10](../requirements/12-acceptance-scenarios.md#ac-10-private-repository)、[AC-21](../requirements/12-acceptance-scenarios.md#ac-21-外部送信とsecret検査)、[AC-31](../requirements/12-acceptance-scenarios.md#ac-31-github-appと本人の権限)

---

[基本設計書の目次](./README.md) ｜ [前の章](./04-workflow.md) ｜ [次の章](./06-runner-and-maps.md)
