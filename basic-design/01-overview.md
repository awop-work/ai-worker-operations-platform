# 01 システムの全体像

**第1部 システム設計** ｜ [目次](./README.md)

## AWOPが管理する開発作業

AWOPは、チームがAIに依頼した開発作業を、依頼内容の合意から変更の統合まで管理します。チームで共有する情報をサーバーに集め、ソースコードの変更と検証は担当者の端末で行います。

### 誰が何を決めるか

| 立場               | 責任を持つ判断                                                                               |
| ------------------ | -------------------------------------------------------------------------------------------- |
| 依頼者             | 目的、作業範囲、受け入れ条件を承認する。これらの変更にも本人の承認が必要                     |
| 担当者             | 作業を引き受け、自分の端末での実行を許可する。契約内で追加の変更が必要になった場合に判断する |
| プロジェクト管理者 | 参加者やリポジトリ、運用設定を管理する。複数の依頼にまたがる競合の優先順位を決める           |

依頼者と担当者は作業ごとに決まり、同じ人が両方を担うこともできます。管理者であっても他人の承認や受領は代行できません。

### 依頼から完了までの管理単位

1. **依頼**には、達成したい目的と相談内容を記録します。承認前は依頼者だけが閲覧できます。
2. **作業契約**には、依頼者が承認した範囲と完了条件を版ごとに記録します。
3. **チケット**は担当者が引き受ける単位です。調査と実装を分け、先に必要な作業を紐づけます。
4. **実行**には、作業を担当した端末、処理結果、検証の根拠を記録します。中断から再開しても同じチケットで経緯を追えます。

> 変更を伴う実装の完了には、検証と評価の合格に加え、検証した変更が基準ブランチに取り込まれたことの確認が必要です。

**参照** [依頼と契約](../requirements/03-request-contract.md#61-request作成) ｜ [完了の判定](../requirements/04-workflow.md#79-doneへの遷移) ｜ [再承認](../requirements/07-conflict-and-gates.md#114-仕様の再承認と計画の見直し) ｜ [AC-02](../requirements/12-acceptance-scenarios.md#ac-02-requestからdoneまで)、[AC-16](../requirements/12-acceptance-scenarios.md#ac-16-explore-taskの正常終了)、[AC-28](../requirements/12-acceptance-scenarios.md#ac-28-範囲追加と契約変更)

## AWOPを構成する4つの要素

**Protocolは、Web、Control Plane、Local Runnerに共通する通信契約を定めるレイヤーです。** たとえば、Local Runnerが返した実行結果をWebで元のチケットに紐づけて表示するには、3つのアプリケーションで識別子の扱いをそろえる必要があります。

| 構成要素 | 役割 |
| --- | --- |
| Web | 依頼やチケットをブラウザに表示し、利用者の操作をControl Planeに送る |
| Control Plane | 共有情報を管理し、本人の権限、競合、実行順を確認する。内部のRun Controllerが作業の状態と完了を確定する |
| Local Runner | 利用者のMacや開発用コンテナ上で動く。本人が許可した範囲でAI、Git、テストを実行し、結果をControl Planeに返す |
| Protocol | 送受信する項目、データ型、入力の制約、エラーの形式、バージョン間の互換性の規則を定める |

### ビルド時の依存関係

矢印は各アプリケーションがビルド時に参照する定義を示します。WebとLocal Runnerはそれぞれ専用のAPI定義を使い、Control Planeは両方を使います。

![Webはブラウザ向けAPI、Local RunnerはRunner向けAPI、Control Planeは両方のAPIをビルド時にProtocolから参照します。](./diagrams/01-protocol.svg)

実行時は各アプリケーションがProtocolの定義に従ってデータを検証します。通信がProtocol専用のサーバーを経由することはありません。

**参照** [第5章 Protocolの構成とバージョン管理](./05-data-and-interfaces.md#protocolの構成とバージョン管理) ｜ [実装の前提](../requirements/10-deployment-and-quality.md#172-実装上の前提) ｜ [ADR 0008 アプリケーションと通信契約の分離](../decisions/0008-decoupled-application-and-repository-boundaries.md#決定) ｜ [ビルド時の依存関係](../detailed-design/architecture/system-architecture.md#3-dependency方向)

## 実行時の通信経路

**ブラウザとLocal Runnerは、それぞれControl Plane（Control Server）と通信します。** 図の矢印は実際の通信経路です。ブラウザがLocal Runnerに直接接続することはありません。

![Caddyはブラウザの要求を画面とAPIに分け、WebとControl Planeへ送ります。Control PlaneはPostgreSQLと成果物の保管領域にデータを保存し、Local Runnerと通信します。両者はGitHubと連携し、Runnerは必要な入力をAIサービスへ送ります。](./diagrams/01-runtime.svg)

### ブラウザからの通信

公開入口のCaddyは、画面の要求をWebへ、APIへの要求をControl Planeへ振り分けます。Control Planeはブラウザから受け取ったセッションCookieで利用者を識別し、その操作を行う権限があるか確認します。

### Local Runnerからの通信

Local RunnerはRunner Tokenで認証を受け、HTTPSとWSSを使ってControl Planeと通信します。ソースコードの変更とテストは利用者の端末で行い、実行結果をControl Planeに送ります。

Codex CLIとClaude CodeはLocal Runnerが利用するAI CLIです。対話欄からの受領指示もRunnerを経由し、Control PlaneがWebと同じ条件で可否を判定します。

**参照** [システム構成](../detailed-design/architecture/system-architecture.md#1-runtime境界) ｜ [実行時の責務](../requirements/coordinator-worker-architecture.md) ｜ [内部API](../requirements/09-interface-and-artifacts.md#151-内部api) ｜ [AC-19](../requirements/12-acceptance-scenarios.md#ac-19-supervisorの実行先)

---

[基本設計書の目次](./README.md) ｜ [次の章](./02-access-and-screens.md)
