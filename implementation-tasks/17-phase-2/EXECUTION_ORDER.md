# 第2フェーズの着手順

[第2フェーズの一覧](./README.md) ｜ [着手条件](../README.md#着手条件) ｜ [第1フェーズの着手順](../EXECUTION_ORDER.md)

## 開始の判断

この表は実行単位134件の開始順です。R2-W00は先行チケットのない作業、以降は各依存先のうち最も遅い段階の次を示します。同じ段階にある作業の完了を一律に待つ必要はありません。依存欄に親IDがある場合は子の全成果と親の受け入れ確認が必要です。

先行チケットなしで検討できるのは[保存結果を表す共通エラー契約](./tickets/AWOP-17-01-C1.md)、[所有者と連携権限の判定](./tickets/AWOP-17-02-C2.md)、[Mac配布物の事前検証](./tickets/AWOP-17-07-C1.md)、[コンテナ版の実行境界と検証方法の決定](./tickets/AWOP-17-08-C1.md)、[DatabaseとSecurityの適用条件の合意](./tickets/AWOP-17-13-C1.md)、[改善提案と採用の物理設計](./tickets/AWOP-17-18-C1.md)です。着手時は[共通規約](../README.md#着手条件)に従い、未決事項、環境、先行成果、実際の差分と予約を確認します。固定した契約で先行できる試験と、実物が必要な結合・受け入れを分けます。

## 第1フェーズから引き継いだ作業

[引き継ぎ一覧](../PHASE_1.md#第2フェーズへの引き継ぎ)の計画見直しは11-C3・C4、再接続とタイムアウト・再試行は23-C1で確認します。25-C5・C6で復旧演習の対象版と実測値を記録します。旧チケットを再開する必要はありません。

## 共有ファイルの扱い

- [リポジトリ境界](../../detailed-design/architecture/system-architecture.md#2-物理repository境界)と[ADR 0009](../../decisions/0009-control-plane-crate-ownership.md)に従います。業務ライブラリ内の処理は所有先で、SQL移行と複数領域をまたぐ確定はControl Planeで扱います。現時点で開発基盤に登録されていない `awop-project-access` と `awop-ops` は、割当前に登録先と権限を確認します。
- 同一のOpenAPI、スキーマ、移行一覧、画面、依存固定ファイルを同時に予約しません。契約変更は対象の `schemas/catalog.json`、`conformance/v1/`、Rust・TypeScriptの対応する生成物を含めて順に検証します。利用側では承認済みの固定版を採用し、変更が必要なマニフェスト、ロック、生成スナップショットだけを着手前に範囲へ明記します。
- 変更先の候補やディレクトリは、着手前に対象ファイルと必要なテストへ絞ります。言語別の解析処理を分けて進める場合も、共通の登録処理は一度に1件だけ統合します。既存の作業ツリー、他の担当者による変更も確認します。
- 新しい処理は削除保留、所属、本人の実行許可、復元世代の制限を既存の入口と同じように適用します。特に[AWOP-17-03-C3](./tickets/AWOP-17-03-C3.md)で確定した制限を[AWOP-17-18-C4](./tickets/AWOP-17-18-C4.md)と[AWOP-17-19-C3](./tickets/AWOP-17-19-C3.md)の実経路で再確認します。

## 統合と公開の判定

| 時点 | 必要な確認 |
| --- | --- |
| 契約と設計 | [未決事項](./README.md#判断が残る項目)のうち対象の判断を終え、版と移行方法を固定する。 |
| 機能の受け入れ | 各親の子を統合し、権限・同時更新・再送・障害時の結果を確認する。認可、排他、復旧、外部書込みは実装者以外も確認する。 |
| 公開候補 | [AWOP-17-25-C1](./tickets/AWOP-17-25-C1.md)で対象版を固定し、[AWOP-17-25-C2](./tickets/AWOP-17-25-C2.md)と[AWOP-17-25-C3](./tickets/AWOP-17-25-C3.md)で各機能と共通の安全条件を確認する。 |
| 公開前に必須の実環境試験 | [AWOP-17-25-C4](./tickets/AWOP-17-25-C4.md)のMac一般Task復旧と[AWOP-17-25-C5](./tickets/AWOP-17-25-C5.md)の実S3からの隔離復元は両方必要。ローカルの試験だけでは代替できない。 |
| 配布と運用 | [AWOP-17-25-C6](./tickets/AWOP-17-25-C6.md)でSEC-01〜04、復旧、性能・容量の判断を照合する。Macの正式リリース・署名・公証・DMG生成と検証はローカルMacで行う。 |
| 提供目標 | [AWOP-17-13](./tickets/AWOP-17-13.md)の専門性は通常手順と分けて達成範囲を報告する。[AWOP-17-17](./tickets/AWOP-17-17.md)の一部未対応や[AWOP-17-24](./tickets/AWOP-17-24.md)の未完了だけで公開は止めない。AMD64の成果物は作成し、動作は未検証と明記する。 |
| 可否判定 | [AWOP-17-25-C7](./tickets/AWOP-17-25-C7.md)で[公開条件](../../requirements/11-release-plan.md#195-feature-freezeとrelease-readiness)と照合する。判定後の本番公開は別途承認を受ける。 |

## 実行単位の一覧

### R2-W00

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-01-C1 保存結果を表す共通エラー契約](./tickets/AWOP-17-01-C1.md) | awop-protocol | 2 | なし |
| [AWOP-17-02-C2 所有者と連携権限の判定](./tickets/AWOP-17-02-C2.md) | awop-project-access | 3 | なし |
| [AWOP-17-07-C1 Mac配布物の事前検証](./tickets/AWOP-17-07-C1.md) | awop-runner | 4 | なし |
| [AWOP-17-08-C1 コンテナ版の実行境界と検証方法の決定](./tickets/AWOP-17-08-C1.md) | ai-worker-operations-platform | 3 | なし |
| [AWOP-17-13-C1 DatabaseとSecurityの適用条件の合意](./tickets/AWOP-17-13-C1.md) | ai-worker-operations-platform | 2 | なし |
| [AWOP-17-18-C1 改善提案と採用の物理設計](./tickets/AWOP-17-18-C1.md) | ai-worker-operations-platform | 3 | なし |

### R2-W01

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-01-C2 トランザクションの結果判定と照会](./tickets/AWOP-17-01-C2.md) | awop-control-plane | 4 | [AWOP-17-01-C1](./tickets/AWOP-17-01-C1.md) |
| [AWOP-17-01-C3 保存結果に応じた案内と再送の抑止](./tickets/AWOP-17-01-C3.md) | awop-web | 2 | [AWOP-17-01-C1](./tickets/AWOP-17-01-C1.md) |
| [AWOP-17-01-C4 通信復旧後の保存結果の照合](./tickets/AWOP-17-01-C4.md) | awop-runner | 3 | [AWOP-17-01-C1](./tickets/AWOP-17-01-C1.md) |
| [AWOP-17-02-C1 ログインと連携の再認可契約](./tickets/AWOP-17-02-C1.md) | awop-protocol | 2 | [AWOP-17-01-C1](./tickets/AWOP-17-01-C1.md) |
| [AWOP-17-03-C2 削除保留中の参加者と管理者の権限](./tickets/AWOP-17-03-C2.md) | awop-project-access | 3 | [AWOP-17-02-C2](./tickets/AWOP-17-02-C2.md) |
| [AWOP-17-07-C2 更新ボタンと登録状態の引継ぎ](./tickets/AWOP-17-07-C2.md) | awop-runner | 4 | [AWOP-17-07-C1](./tickets/AWOP-17-07-C1.md) |
| [AWOP-17-19-C1 報告と問い合わせの保存設計](./tickets/AWOP-17-19-C1.md) | ai-worker-operations-platform | 3 | [AWOP-17-18-C1](./tickets/AWOP-17-18-C1.md) |
| [AWOP-17-22-C1 配布担当の境界と検証記録の確定](./tickets/AWOP-17-22-C1.md) | ai-worker-operations-platform | 2 | [AWOP-17-08-C1](./tickets/AWOP-17-08-C1.md) |

### R2-W02

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-02-C3 セッション別の暗号化保存と失効](./tickets/AWOP-17-02-C3.md) | awop-control-plane | 5 | [AWOP-17-02-C1](./tickets/AWOP-17-02-C1.md) |
| [AWOP-17-02-C5 再認可・連携の案内とログアウト](./tickets/AWOP-17-02-C5.md) | awop-web | 3 | [AWOP-17-02-C1](./tickets/AWOP-17-02-C1.md)、[AWOP-17-01-C3](./tickets/AWOP-17-01-C3.md) |
| [AWOP-17-03-C1 保留の理由・制限・削除結果の契約](./tickets/AWOP-17-03-C1.md) | awop-protocol | 2 | [AWOP-17-02-C1](./tickets/AWOP-17-02-C1.md) |
| [AWOP-17-06-C2 所有者ごとの名前と連携の扱い](./tickets/AWOP-17-06-C2.md) | awop-project-access | 3 | [AWOP-17-03-C2](./tickets/AWOP-17-03-C2.md) |
| [AWOP-17-08-C2 Linux CLIのビルドと導入前検証](./tickets/AWOP-17-08-C2.md) | awop-runner | 5 | [AWOP-17-08-C1](./tickets/AWOP-17-08-C1.md)、[AWOP-17-07-C1](./tickets/AWOP-17-07-C1.md)、[AWOP-17-07-C2](./tickets/AWOP-17-07-C2.md) |
| [AWOP-17-20-C2 暗号化した保存世代と削除台帳の読み書き](./tickets/AWOP-17-20-C2.md) | awop-control-plane | 5 | [AWOP-17-01-C2](./tickets/AWOP-17-01-C2.md) |
| [AWOP-17-22-C2 検証済みの配布一式を導入完了まで保護する](./tickets/AWOP-17-22-C2.md) | awop-ops | 4 | [AWOP-17-22-C1](./tickets/AWOP-17-22-C1.md) |

### R2-W03

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-02-C4 連携許可と初期解析の予約](./tickets/AWOP-17-02-C4.md) | awop-control-plane | 4 | [AWOP-17-02-C2](./tickets/AWOP-17-02-C2.md)、[AWOP-17-02-C3](./tickets/AWOP-17-02-C3.md) |
| [AWOP-17-02-C6 招待受諾とAppログインの接続](./tickets/AWOP-17-02-C6.md) | awop-control-plane | 3 | [AWOP-17-02-C3](./tickets/AWOP-17-02-C3.md)、[AWOP-17-02-C2](./tickets/AWOP-17-02-C2.md) |
| [AWOP-17-03-C4 削除保留の表示と再試行](./tickets/AWOP-17-03-C4.md) | awop-web | 3 | [AWOP-17-03-C1](./tickets/AWOP-17-03-C1.md)、[AWOP-17-02-C5](./tickets/AWOP-17-02-C5.md) |
| [AWOP-17-04-C1 候補と下書きの受け渡し](./tickets/AWOP-17-04-C1.md) | awop-protocol | 2 | [AWOP-17-02-C1](./tickets/AWOP-17-02-C1.md)、[AWOP-17-03-C1](./tickets/AWOP-17-03-C1.md) |
| [AWOP-17-22-C3 Staging入口とログイン復帰経路](./tickets/AWOP-17-22-C3.md) | awop-ops | 3 | [AWOP-17-22-C2](./tickets/AWOP-17-22-C2.md)、[AWOP-17-02-C3](./tickets/AWOP-17-02-C3.md) |

### R2-W04

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-03-C3 削除の確定と保留中の操作制限](./tickets/AWOP-17-03-C3.md) | awop-control-plane | 5 | [AWOP-17-03-C1](./tickets/AWOP-17-03-C1.md)、[AWOP-17-03-C2](./tickets/AWOP-17-03-C2.md)、[AWOP-17-20-C2](./tickets/AWOP-17-20-C2.md)、[AWOP-17-02-C4](./tickets/AWOP-17-02-C4.md)、[AWOP-17-01-C2](./tickets/AWOP-17-01-C2.md) |
| [AWOP-17-04-C2 候補の保存範囲と期限](./tickets/AWOP-17-04-C2.md) | awop-workflow | 4 | [AWOP-17-04-C1](./tickets/AWOP-17-04-C1.md) |
| [AWOP-17-04-C4 Supervisorによる要望分割と対話](./tickets/AWOP-17-04-C4.md) | awop-runner | 4 | [AWOP-17-04-C1](./tickets/AWOP-17-04-C1.md)、[AWOP-17-01-C4](./tickets/AWOP-17-01-C4.md) |
| [AWOP-17-04-C5 依頼のプレビューと下書き再開](./tickets/AWOP-17-04-C5.md) | awop-web | 3 | [AWOP-17-04-C1](./tickets/AWOP-17-04-C1.md)、[AWOP-17-02-C5](./tickets/AWOP-17-02-C5.md) |
| [AWOP-17-06-C1 Runner名と置き換え対象の契約](./tickets/AWOP-17-06-C1.md) | awop-protocol | 2 | [AWOP-17-03-C1](./tickets/AWOP-17-03-C1.md)、[AWOP-17-04-C1](./tickets/AWOP-17-04-C1.md) |
| [AWOP-17-22-C4 ログイン復帰とセッション失効の実環境確認](./tickets/AWOP-17-22-C4.md) | ai-worker-operations-platform | 2 | [AWOP-17-22-C3](./tickets/AWOP-17-22-C3.md)、[AWOP-17-02-C5](./tickets/AWOP-17-02-C5.md)、[AWOP-17-02-C4](./tickets/AWOP-17-02-C4.md) |

### R2-W05

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-03-C5 削除が確定しない場合の運営手順](./tickets/AWOP-17-03-C5.md) | ai-worker-operations-platform | 2 | [AWOP-17-03-C3](./tickets/AWOP-17-03-C3.md)、[AWOP-17-03-C4](./tickets/AWOP-17-03-C4.md) |
| [AWOP-17-04-C3 候補の永続化と自動削除](./tickets/AWOP-17-04-C3.md) | awop-control-plane | 4 | [AWOP-17-04-C2](./tickets/AWOP-17-04-C2.md)、[AWOP-17-03-C3](./tickets/AWOP-17-03-C3.md) |
| [AWOP-17-05-C1 計画の根拠と調査依存の契約](./tickets/AWOP-17-05-C1.md) | awop-protocol | 3 | [AWOP-17-04-C1](./tickets/AWOP-17-04-C1.md)、[AWOP-17-06-C1](./tickets/AWOP-17-06-C1.md) |
| [AWOP-17-06-C4 Runner設定と置き換えの導線](./tickets/AWOP-17-06-C4.md) | awop-web | 3 | [AWOP-17-06-C1](./tickets/AWOP-17-06-C1.md)、[AWOP-17-02-C5](./tickets/AWOP-17-02-C5.md) |
| [AWOP-17-06-C5 登録と改名をMac版の接続に反映する](./tickets/AWOP-17-06-C5.md) | awop-runner | 3 | [AWOP-17-06-C1](./tickets/AWOP-17-06-C1.md)、[AWOP-17-01-C4](./tickets/AWOP-17-01-C4.md)、[AWOP-17-07-C2](./tickets/AWOP-17-07-C2.md) |

### R2-W06

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-05-C2 調査の要否と実装内容の更新案](./tickets/AWOP-17-05-C2.md) | awop-runner | 5 | [AWOP-17-05-C1](./tickets/AWOP-17-05-C1.md)、[AWOP-17-04-C4](./tickets/AWOP-17-04-C4.md) |
| [AWOP-17-05-C3 実装と調査の作成・差し替え規則](./tickets/AWOP-17-05-C3.md) | awop-workflow | 5 | [AWOP-17-05-C1](./tickets/AWOP-17-05-C1.md)、[AWOP-17-04-C2](./tickets/AWOP-17-04-C2.md) |
| [AWOP-17-05-C5 調査待ちとチケット関係図](./tickets/AWOP-17-05-C5.md) | awop-web | 3 | [AWOP-17-05-C1](./tickets/AWOP-17-05-C1.md)、[AWOP-17-04-C5](./tickets/AWOP-17-04-C5.md)、[AWOP-17-03-C4](./tickets/AWOP-17-03-C4.md) |
| [AWOP-17-06-C3 登録と失効の一括確定](./tickets/AWOP-17-06-C3.md) | awop-control-plane | 5 | [AWOP-17-06-C1](./tickets/AWOP-17-06-C1.md)、[AWOP-17-06-C2](./tickets/AWOP-17-06-C2.md)、[AWOP-17-02-C3](./tickets/AWOP-17-02-C3.md)、[AWOP-17-04-C3](./tickets/AWOP-17-04-C3.md) |
| [AWOP-17-07-C3 Mac版の導入・更新・解除の案内](./tickets/AWOP-17-07-C3.md) | awop-web | 2 | [AWOP-17-06-C4](./tickets/AWOP-17-06-C4.md) |
| [AWOP-17-08-C3 登録情報と工程別の実行制限](./tickets/AWOP-17-08-C3.md) | awop-runner | 5 | [AWOP-17-08-C1](./tickets/AWOP-17-08-C1.md)、[AWOP-17-06-C5](./tickets/AWOP-17-06-C5.md) |
| [AWOP-17-09-C1 受領専用APIと候補・優先度の契約](./tickets/AWOP-17-09-C1.md) | awop-protocol | 3 | [AWOP-17-05-C1](./tickets/AWOP-17-05-C1.md)、[AWOP-17-06-C1](./tickets/AWOP-17-06-C1.md) |

### R2-W07

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-05-C4 調査結果の検証と同一IDへの反映](./tickets/AWOP-17-05-C4.md) | awop-control-plane | 5 | [AWOP-17-05-C3](./tickets/AWOP-17-05-C3.md)、[AWOP-17-04-C3](./tickets/AWOP-17-04-C3.md)、[AWOP-17-03-C3](./tickets/AWOP-17-03-C3.md)、[AWOP-17-06-C3](./tickets/AWOP-17-06-C3.md) |
| [AWOP-17-08-C4 ターミナルでの登録・実行許可・状態照会](./tickets/AWOP-17-08-C4.md) | awop-runner | 4 | [AWOP-17-08-C2](./tickets/AWOP-17-08-C2.md)、[AWOP-17-08-C3](./tickets/AWOP-17-08-C3.md)、[AWOP-17-06-C3](./tickets/AWOP-17-06-C3.md) |
| [AWOP-17-08-C6 コンテナ向けの導入案内と状態表示](./tickets/AWOP-17-08-C6.md) | awop-web | 2 | [AWOP-17-08-C1](./tickets/AWOP-17-08-C1.md)、[AWOP-17-07-C3](./tickets/AWOP-17-07-C3.md) |
| [AWOP-17-09-C2 着手可能性・優先度・順序](./tickets/AWOP-17-09-C2.md) | awop-workflow | 4 | [AWOP-17-09-C1](./tickets/AWOP-17-09-C1.md)、[AWOP-17-05-C3](./tickets/AWOP-17-05-C3.md) |
| [AWOP-17-09-C5 候補・優先度編集と実行先の選択](./tickets/AWOP-17-09-C5.md) | awop-web | 4 | [AWOP-17-09-C1](./tickets/AWOP-17-09-C1.md)、[AWOP-17-05-C5](./tickets/AWOP-17-05-C5.md)、[AWOP-17-06-C4](./tickets/AWOP-17-06-C4.md)、[AWOP-17-01-C3](./tickets/AWOP-17-01-C3.md) |
| [AWOP-17-10-C1 修正履歴と本人の指示の契約](./tickets/AWOP-17-10-C1.md) | awop-protocol | 2 | [AWOP-17-09-C1](./tickets/AWOP-17-09-C1.md) |

### R2-W08

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-08-C5 自動起動・更新・解除のライフサイクル](./tickets/AWOP-17-08-C5.md) | awop-runner | 5 | [AWOP-17-08-C4](./tickets/AWOP-17-08-C4.md) |
| [AWOP-17-09-C3 受領時の再判定と予約](./tickets/AWOP-17-09-C3.md) | awop-workflow | 5 | [AWOP-17-09-C2](./tickets/AWOP-17-09-C2.md) |
| [AWOP-17-09-C6 両CLIでの候補照会と明示受領](./tickets/AWOP-17-09-C6.md) | awop-runner | 3 | [AWOP-17-09-C1](./tickets/AWOP-17-09-C1.md)、[AWOP-17-04-C4](./tickets/AWOP-17-04-C4.md)、[AWOP-17-08-C4](./tickets/AWOP-17-08-C4.md)、[AWOP-17-05-C2](./tickets/AWOP-17-05-C2.md) |
| [AWOP-17-10-C4 差し戻しの根拠と次の修正案](./tickets/AWOP-17-10-C4.md) | awop-runner | 4 | [AWOP-17-10-C1](./tickets/AWOP-17-10-C1.md)、[AWOP-17-05-C2](./tickets/AWOP-17-05-C2.md) |
| [AWOP-17-10-C5 Task詳細での訂正と実行指示](./tickets/AWOP-17-10-C5.md) | awop-web | 3 | [AWOP-17-10-C1](./tickets/AWOP-17-10-C1.md)、[AWOP-17-09-C5](./tickets/AWOP-17-09-C5.md) |
| [AWOP-17-11-C1 範囲追加・再承認・再開条件の契約](./tickets/AWOP-17-11-C1.md) | awop-protocol | 3 | [AWOP-17-10-C1](./tickets/AWOP-17-10-C1.md) |

### R2-W09

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-09-C4 候補照会と受領のサーバー処理](./tickets/AWOP-17-09-C4.md) | awop-control-plane | 5 | [AWOP-17-09-C3](./tickets/AWOP-17-09-C3.md)、[AWOP-17-06-C3](./tickets/AWOP-17-06-C3.md)、[AWOP-17-05-C4](./tickets/AWOP-17-05-C4.md)、[AWOP-17-03-C3](./tickets/AWOP-17-03-C3.md)、[AWOP-17-01-C2](./tickets/AWOP-17-01-C2.md)、[AWOP-17-04-C3](./tickets/AWOP-17-04-C3.md) |
| [AWOP-17-10-C2 修正回数と待機の遷移](./tickets/AWOP-17-10-C2.md) | awop-workflow | 4 | [AWOP-17-10-C1](./tickets/AWOP-17-10-C1.md)、[AWOP-17-09-C3](./tickets/AWOP-17-09-C3.md) |
| [AWOP-17-11-C5 追加修正の申請と作業状態の照合](./tickets/AWOP-17-11-C5.md) | awop-runner | 5 | [AWOP-17-11-C1](./tickets/AWOP-17-11-C1.md)、[AWOP-17-10-C4](./tickets/AWOP-17-10-C4.md)、[AWOP-17-09-C6](./tickets/AWOP-17-09-C6.md) |
| [AWOP-17-11-C6 追加修正の判断と計画見直し画面](./tickets/AWOP-17-11-C6.md) | awop-web | 4 | [AWOP-17-11-C1](./tickets/AWOP-17-11-C1.md)、[AWOP-17-10-C5](./tickets/AWOP-17-10-C5.md) |
| [AWOP-17-12-C1 通知種別と既読位置の契約](./tickets/AWOP-17-12-C1.md) | awop-protocol | 2 | [AWOP-17-11-C1](./tickets/AWOP-17-11-C1.md) |

### R2-W10

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-10-C3 修正履歴の保存と再指示の確定](./tickets/AWOP-17-10-C3.md) | awop-control-plane | 4 | [AWOP-17-10-C2](./tickets/AWOP-17-10-C2.md)、[AWOP-17-09-C4](./tickets/AWOP-17-09-C4.md) |
| [AWOP-17-11-C2 契約内で続行できる作業と承認待ち](./tickets/AWOP-17-11-C2.md) | awop-workflow | 4 | [AWOP-17-11-C1](./tickets/AWOP-17-11-C1.md)、[AWOP-17-10-C2](./tickets/AWOP-17-10-C2.md) |
| [AWOP-17-12-C3 未読印と開いている端末のトースト](./tickets/AWOP-17-12-C3.md) | awop-web | 3 | [AWOP-17-12-C1](./tickets/AWOP-17-12-C1.md)、[AWOP-17-11-C6](./tickets/AWOP-17-11-C6.md) |
| [AWOP-17-13-C2 実行した手順とモデルの結果契約](./tickets/AWOP-17-13-C2.md) | awop-protocol | 2 | [AWOP-17-10-C1](./tickets/AWOP-17-10-C1.md)、[AWOP-17-12-C1](./tickets/AWOP-17-12-C1.md) |
| [AWOP-17-23-C2 Checkpoint・作業状態・操作の照合](./tickets/AWOP-17-23-C2.md) | awop-runner | 4 | [AWOP-17-11-C5](./tickets/AWOP-17-11-C5.md)、[AWOP-17-08-C5](./tickets/AWOP-17-08-C5.md) |

### R2-W11

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-11-C3 再承認時の全停止と再開の一意性](./tickets/AWOP-17-11-C3.md) | awop-workflow | 4 | [AWOP-17-11-C2](./tickets/AWOP-17-11-C2.md) |
| [AWOP-17-13-C3 両CLIの通常手順と読み書きの制限](./tickets/AWOP-17-13-C3.md) | awop-runner | 4 | [AWOP-17-13-C2](./tickets/AWOP-17-13-C2.md)、[AWOP-17-08-C3](./tickets/AWOP-17-08-C3.md)、[AWOP-17-10-C4](./tickets/AWOP-17-10-C4.md)、[AWOP-17-04-C4](./tickets/AWOP-17-04-C4.md) |
| [AWOP-17-14-C1 Git操作・統合確認・監査状態の契約](./tickets/AWOP-17-14-C1.md) | awop-protocol | 2 | [AWOP-17-11-C1](./tickets/AWOP-17-11-C1.md)、[AWOP-17-13-C2](./tickets/AWOP-17-13-C2.md) |

### R2-W12

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-11-C4 コメント・判断・新計画を停止したTaskへ接続](./tickets/AWOP-17-11-C4.md) | awop-control-plane | 5 | [AWOP-17-11-C3](./tickets/AWOP-17-11-C3.md)、[AWOP-17-10-C3](./tickets/AWOP-17-10-C3.md) |
| [AWOP-17-13-C4 Evaluatorから調査・実装へ確認手順を展開](./tickets/AWOP-17-13-C4.md) | awop-runner | 4 | [AWOP-17-13-C1](./tickets/AWOP-17-13-C1.md)、[AWOP-17-13-C3](./tickets/AWOP-17-13-C3.md)、[AWOP-17-11-C5](./tickets/AWOP-17-11-C5.md) |
| [AWOP-17-14-C2 本人のGit認証と通知欠落後の照合](./tickets/AWOP-17-14-C2.md) | awop-runner | 5 | [AWOP-17-14-C1](./tickets/AWOP-17-14-C1.md)、[AWOP-17-01-C4](./tickets/AWOP-17-01-C4.md) |
| [AWOP-17-14-C4 変更の有無による完了条件の分岐](./tickets/AWOP-17-14-C4.md) | awop-workflow | 4 | [AWOP-17-14-C1](./tickets/AWOP-17-14-C1.md)、[AWOP-17-11-C3](./tickets/AWOP-17-11-C3.md) |
| [AWOP-17-14-C6 自動操作の設定と手動の統合確認](./tickets/AWOP-17-14-C6.md) | awop-web | 3 | [AWOP-17-14-C1](./tickets/AWOP-17-14-C1.md)、[AWOP-17-12-C3](./tickets/AWOP-17-12-C3.md) |
| [AWOP-17-15-C1 進捗・バッチ・版別グラフの入出力](./tickets/AWOP-17-15-C1.md) | awop-protocol | 3 | [AWOP-17-12-C1](./tickets/AWOP-17-12-C1.md)、[AWOP-17-06-C1](./tickets/AWOP-17-06-C1.md)、[AWOP-17-14-C1](./tickets/AWOP-17-14-C1.md) |

### R2-W13

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-12-C2 本人だけへの配信と既読位置の保存](./tickets/AWOP-17-12-C2.md) | awop-control-plane | 4 | [AWOP-17-12-C1](./tickets/AWOP-17-12-C1.md)、[AWOP-17-11-C4](./tickets/AWOP-17-11-C4.md) |
| [AWOP-17-14-C3 リモート基準ブランチの統合証明](./tickets/AWOP-17-14-C3.md) | awop-runner | 4 | [AWOP-17-14-C2](./tickets/AWOP-17-14-C2.md) |
| [AWOP-17-14-C5 Git操作と統合確認を個別に記録する](./tickets/AWOP-17-14-C5.md) | awop-control-plane | 4 | [AWOP-17-14-C4](./tickets/AWOP-17-14-C4.md)、[AWOP-17-01-C2](./tickets/AWOP-17-01-C2.md)、[AWOP-17-11-C4](./tickets/AWOP-17-11-C4.md) |
| [AWOP-17-15-C2 解析予約・下書き・履歴の分離](./tickets/AWOP-17-15-C2.md) | awop-repository-map | 4 | [AWOP-17-15-C1](./tickets/AWOP-17-15-C1.md) |
| [AWOP-17-15-C4 初回解析の切断処理と除外対象](./tickets/AWOP-17-15-C4.md) | awop-runner | 4 | [AWOP-17-15-C1](./tickets/AWOP-17-15-C1.md)、[AWOP-17-05-C2](./tickets/AWOP-17-05-C2.md)、[AWOP-17-08-C3](./tickets/AWOP-17-08-C3.md) |
| [AWOP-17-15-C5 進捗不明と対象ごとの下書き確定](./tickets/AWOP-17-15-C5.md) | awop-web | 4 | [AWOP-17-15-C1](./tickets/AWOP-17-15-C1.md)、[AWOP-17-14-C6](./tickets/AWOP-17-14-C6.md) |
| [AWOP-17-16-C3 マップ反映前の受領再判定](./tickets/AWOP-17-16-C3.md) | awop-workflow | 3 | [AWOP-17-14-C4](./tickets/AWOP-17-14-C4.md)、[AWOP-17-09-C3](./tickets/AWOP-17-09-C3.md) |
| [AWOP-17-18-C2 改善解析と提案の操作契約](./tickets/AWOP-17-18-C2.md) | awop-protocol | 3 | [AWOP-17-18-C1](./tickets/AWOP-17-18-C1.md)、[AWOP-17-15-C1](./tickets/AWOP-17-15-C1.md)、[AWOP-17-14-C1](./tickets/AWOP-17-14-C1.md) |
| [AWOP-17-23-C1 Lease失効と再接続時の新しい実行](./tickets/AWOP-17-23-C1.md) | awop-control-plane | 4 | [AWOP-17-09-C4](./tickets/AWOP-17-09-C4.md)、[AWOP-17-11-C4](./tickets/AWOP-17-11-C4.md) |

### R2-W14

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-13-C5 工程別の分析記録と結果の照合](./tickets/AWOP-17-13-C5.md) | awop-control-plane | 3 | [AWOP-17-13-C2](./tickets/AWOP-17-13-C2.md)、[AWOP-17-10-C3](./tickets/AWOP-17-10-C3.md)、[AWOP-17-12-C2](./tickets/AWOP-17-12-C2.md) |
| [AWOP-17-14-C7 自動操作と手動操作の前提確認を共通化する](./tickets/AWOP-17-14-C7.md) | awop-control-plane | 4 | [AWOP-17-14-C4](./tickets/AWOP-17-14-C4.md)、[AWOP-17-14-C5](./tickets/AWOP-17-14-C5.md) |
| [AWOP-17-15-C3 解析の再開判定と一括処理の制御](./tickets/AWOP-17-15-C3.md) | awop-control-plane | 4 | [AWOP-17-15-C2](./tickets/AWOP-17-15-C2.md)、[AWOP-17-02-C4](./tickets/AWOP-17-02-C4.md)、[AWOP-17-03-C3](./tickets/AWOP-17-03-C3.md) |
| [AWOP-17-15-C6 履歴から開くファイルとコードグラフ](./tickets/AWOP-17-15-C6.md) | awop-web | 4 | [AWOP-17-15-C5](./tickets/AWOP-17-15-C5.md) |
| [AWOP-17-16-C1 統合した差分と周辺ノードの再解析](./tickets/AWOP-17-16-C1.md) | awop-runner | 4 | [AWOP-17-14-C3](./tickets/AWOP-17-14-C3.md)、[AWOP-17-15-C4](./tickets/AWOP-17-15-C4.md) |
| [AWOP-17-16-C2 根拠が一致する増分だけを公開する](./tickets/AWOP-17-16-C2.md) | awop-repository-map | 4 | [AWOP-17-15-C2](./tickets/AWOP-17-15-C2.md) |
| [AWOP-17-17-C1 TypeScript・JavaScriptの宣言と参照](./tickets/AWOP-17-17-C1.md) | awop-runner | 3 | [AWOP-17-15-C4](./tickets/AWOP-17-15-C4.md) |
| [AWOP-17-17-C2 Rustの宣言と参照](./tickets/AWOP-17-17-C2.md) | awop-runner | 4 | [AWOP-17-15-C4](./tickets/AWOP-17-15-C4.md) |
| [AWOP-17-17-C3 Goの宣言と参照](./tickets/AWOP-17-17-C3.md) | awop-runner | 4 | [AWOP-17-15-C4](./tickets/AWOP-17-15-C4.md) |
| [AWOP-17-17-C4 Pythonの宣言と参照](./tickets/AWOP-17-17-C4.md) | awop-runner | 4 | [AWOP-17-15-C4](./tickets/AWOP-17-15-C4.md) |
| [AWOP-17-17-C5 Java・Kotlinの宣言と参照](./tickets/AWOP-17-17-C5.md) | awop-runner | 5 | [AWOP-17-15-C4](./tickets/AWOP-17-15-C4.md) |
| [AWOP-17-17-C6 C・C++の宣言と参照](./tickets/AWOP-17-17-C6.md) | awop-runner | 5 | [AWOP-17-15-C4](./tickets/AWOP-17-15-C4.md) |
| [AWOP-17-17-C7 C#の宣言と参照](./tickets/AWOP-17-17-C7.md) | awop-runner | 4 | [AWOP-17-15-C4](./tickets/AWOP-17-15-C4.md) |
| [AWOP-17-17-C8 PHPの宣言と参照](./tickets/AWOP-17-17-C8.md) | awop-runner | 4 | [AWOP-17-15-C4](./tickets/AWOP-17-15-C4.md) |
| [AWOP-17-17-C9 Swiftの宣言と参照](./tickets/AWOP-17-17-C9.md) | awop-runner | 4 | [AWOP-17-15-C4](./tickets/AWOP-17-15-C4.md) |
| [AWOP-17-18-C3 手戻りの発生日と出典の判定](./tickets/AWOP-17-18-C3.md) | awop-workflow | 4 | [AWOP-17-18-C2](./tickets/AWOP-17-18-C2.md)、[AWOP-17-04-C2](./tickets/AWOP-17-04-C2.md)、[AWOP-17-10-C2](./tickets/AWOP-17-10-C2.md) |
| [AWOP-17-18-C5 開発中の検出と読取専用の改善解析](./tickets/AWOP-17-18-C5.md) | awop-runner | 5 | [AWOP-17-18-C2](./tickets/AWOP-17-18-C2.md)、[AWOP-17-13-C3](./tickets/AWOP-17-13-C3.md)、[AWOP-17-15-C4](./tickets/AWOP-17-15-C4.md)、[AWOP-17-11-C5](./tickets/AWOP-17-11-C5.md) |
| [AWOP-17-18-C8 改善解析と「AIからの提案」画面](./tickets/AWOP-17-18-C8.md) | awop-web | 4 | [AWOP-17-18-C2](./tickets/AWOP-17-18-C2.md)、[AWOP-17-12-C3](./tickets/AWOP-17-12-C3.md)、[AWOP-17-03-C4](./tickets/AWOP-17-03-C4.md) |
| [AWOP-17-19-C2 報告・受付・本体改善の契約](./tickets/AWOP-17-19-C2.md) | awop-protocol | 3 | [AWOP-17-19-C1](./tickets/AWOP-17-19-C1.md)、[AWOP-17-18-C2](./tickets/AWOP-17-18-C2.md) |
| [AWOP-17-23-C3 切断・待機・中止の復旧表示](./tickets/AWOP-17-23-C3.md) | awop-web | 2 | [AWOP-17-23-C1](./tickets/AWOP-17-23-C1.md)、[AWOP-17-14-C6](./tickets/AWOP-17-14-C6.md)、[AWOP-17-08-C6](./tickets/AWOP-17-08-C6.md) |

### R2-W15

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-08-C7 ARM64コンテナでの接続受け入れ](./tickets/AWOP-17-08-C7.md) | ai-worker-operations-platform | 3 | [依存欄の8件](./tickets/AWOP-17-08-C7.md) |
| [AWOP-17-13-C6 両CLI・3工程・3手順の実機照合](./tickets/AWOP-17-13-C6.md) | ai-worker-operations-platform | 3 | [AWOP-17-13-C4](./tickets/AWOP-17-13-C4.md)、[AWOP-17-13-C5](./tickets/AWOP-17-13-C5.md)、[AWOP-17-09-C4](./tickets/AWOP-17-09-C4.md) |
| [AWOP-17-16-C4 完了後の増分反映と版競合の処理](./tickets/AWOP-17-16-C4.md) | awop-control-plane | 4 | [AWOP-17-16-C1](./tickets/AWOP-17-16-C1.md)、[AWOP-17-16-C2](./tickets/AWOP-17-16-C2.md)、[AWOP-17-16-C3](./tickets/AWOP-17-16-C3.md)、[AWOP-17-14-C5](./tickets/AWOP-17-14-C5.md)、[AWOP-17-15-C3](./tickets/AWOP-17-15-C3.md) |
| [AWOP-17-18-C4 本人のRunnerへの解析予約と停止](./tickets/AWOP-17-18-C4.md) | awop-control-plane | 5 | [AWOP-17-18-C3](./tickets/AWOP-17-18-C3.md)、[AWOP-17-03-C3](./tickets/AWOP-17-03-C3.md)、[AWOP-17-13-C5](./tickets/AWOP-17-13-C5.md)、[AWOP-17-15-C3](./tickets/AWOP-17-15-C3.md)、[AWOP-17-20-C2](./tickets/AWOP-17-20-C2.md) |
| [AWOP-17-19-C6 本体改善の確認方法だけを提案する](./tickets/AWOP-17-19-C6.md) | awop-runner | 3 | [AWOP-17-19-C2](./tickets/AWOP-17-19-C2.md)、[AWOP-17-18-C5](./tickets/AWOP-17-18-C5.md)、[AWOP-17-11-C5](./tickets/AWOP-17-11-C5.md) |
| [AWOP-17-19-C7 顧客側の報告確認と取消し](./tickets/AWOP-17-19-C7.md) | awop-web | 3 | [AWOP-17-19-C2](./tickets/AWOP-17-19-C2.md)、[AWOP-17-18-C8](./tickets/AWOP-17-18-C8.md) |
| [AWOP-17-20-C1 バックアップ失敗通知の閲覧契約](./tickets/AWOP-17-20-C1.md) | awop-protocol | 2 | [AWOP-17-12-C1](./tickets/AWOP-17-12-C1.md)、[AWOP-17-03-C1](./tickets/AWOP-17-03-C1.md)、[AWOP-17-19-C2](./tickets/AWOP-17-19-C2.md) |
| [AWOP-17-24 ドラフトPR作成直後の通信断をStagingで確認する](./tickets/AWOP-17-24.md) | ai-worker-operations-platform | 2 | [AWOP-17-14](./tickets/AWOP-17-14.md)、[AWOP-17-22-C4](./tickets/AWOP-17-22-C4.md)、[AWOP-17-23-C2](./tickets/AWOP-17-23-C2.md) |

### R2-W16

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-18-C6 提案・出典の集約と改善後の再発](./tickets/AWOP-17-18-C6.md) | awop-control-plane | 5 | [AWOP-17-18-C4](./tickets/AWOP-17-18-C4.md)、[AWOP-17-18-C5](./tickets/AWOP-17-18-C5.md) |
| [AWOP-17-19-C8 開発管理者の問い合わせと本体改善画面](./tickets/AWOP-17-19-C8.md) | awop-web | 4 | [AWOP-17-19-C2](./tickets/AWOP-17-19-C2.md)、[AWOP-17-19-C7](./tickets/AWOP-17-19-C7.md) |
| [AWOP-17-20-C3 本番スケジュール、世代保持と失敗通知](./tickets/AWOP-17-20-C3.md) | awop-control-plane | 4 | [AWOP-17-20-C1](./tickets/AWOP-17-20-C1.md)、[AWOP-17-20-C2](./tickets/AWOP-17-20-C2.md) |
| [AWOP-17-21-C1 処理の集中箇所と比較条件の記録](./tickets/AWOP-17-21-C1.md) | ai-worker-operations-platform | 3 | [AWOP-17-15-C3](./tickets/AWOP-17-15-C3.md)、[AWOP-17-15-C6](./tickets/AWOP-17-15-C6.md)、[AWOP-17-18-C4](./tickets/AWOP-17-18-C4.md)、[AWOP-17-18-C8](./tickets/AWOP-17-18-C8.md)、[AWOP-17-18-C5](./tickets/AWOP-17-18-C5.md)、[AWOP-17-15-C4](./tickets/AWOP-17-15-C4.md) |

### R2-W17

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-18-C7 採用から非公開の依頼を一度だけ作る](./tickets/AWOP-17-18-C7.md) | awop-control-plane | 4 | [AWOP-17-18-C6](./tickets/AWOP-17-18-C6.md)、[AWOP-17-04-C3](./tickets/AWOP-17-04-C3.md) |
| [AWOP-17-20-C4 本番運用者だけのバックアップ通知](./tickets/AWOP-17-20-C4.md) | awop-web | 2 | [AWOP-17-20-C1](./tickets/AWOP-17-20-C1.md)、[AWOP-17-19-C8](./tickets/AWOP-17-19-C8.md) |
| [AWOP-17-21-C2 高負荷処理の制限と安全処理の優先](./tickets/AWOP-17-21-C2.md) | awop-control-plane | 4 | [AWOP-17-21-C1](./tickets/AWOP-17-21-C1.md)、[AWOP-17-09-C4](./tickets/AWOP-17-09-C4.md)、[AWOP-17-13-C5](./tickets/AWOP-17-13-C5.md) |
| [AWOP-17-21-C3 大きなグラフの初期表示と再描画](./tickets/AWOP-17-21-C3.md) | awop-web | 3 | [AWOP-17-21-C1](./tickets/AWOP-17-21-C1.md)、[AWOP-17-15-C6](./tickets/AWOP-17-15-C6.md) |

### R2-W18

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-19-C3 報告の固定、取消し、収集の排他](./tickets/AWOP-17-19-C3.md) | awop-control-plane | 5 | [AWOP-17-19-C2](./tickets/AWOP-17-19-C2.md)、[AWOP-17-18-C7](./tickets/AWOP-17-18-C7.md)、[AWOP-17-03-C3](./tickets/AWOP-17-03-C3.md) |
| [AWOP-17-21-C4 改善後の測定と本番上限の判断](./tickets/AWOP-17-21-C4.md) | ai-worker-operations-platform | 3 | [AWOP-17-21-C2](./tickets/AWOP-17-21-C2.md)、[AWOP-17-21-C3](./tickets/AWOP-17-21-C3.md) |

### R2-W19

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-19-C4 問い合わせの閲覧、監査、削除時の処理](./tickets/AWOP-17-19-C4.md) | awop-control-plane | 5 | [AWOP-17-19-C3](./tickets/AWOP-17-19-C3.md) |

### R2-W20

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-19-C5 本体提案への自動集約と手動移動](./tickets/AWOP-17-19-C5.md) | awop-control-plane | 4 | [AWOP-17-19-C4](./tickets/AWOP-17-19-C4.md) |
| [AWOP-17-20-C5 最新台帳による除外と復元世代の切替](./tickets/AWOP-17-20-C5.md) | awop-control-plane | 5 | [AWOP-17-20-C3](./tickets/AWOP-17-20-C3.md)、[AWOP-17-19-C4](./tickets/AWOP-17-19-C4.md)、[AWOP-17-03-C3](./tickets/AWOP-17-03-C3.md) |

### R2-W21

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-20-C6 環境ごとの保存と手動復元の運用設定](./tickets/AWOP-17-20-C6.md) | awop-ops | 3 | [AWOP-17-20-C3](./tickets/AWOP-17-20-C3.md)、[AWOP-17-20-C5](./tickets/AWOP-17-20-C5.md)、[AWOP-17-22-C3](./tickets/AWOP-17-22-C3.md) |
| [AWOP-17-20-C7 削除前の世代から戻す運用手順](./tickets/AWOP-17-20-C7.md) | ai-worker-operations-platform | 2 | [AWOP-17-20-C5](./tickets/AWOP-17-20-C5.md)、[AWOP-17-03-C5](./tickets/AWOP-17-03-C5.md) |

### R2-W22

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-25-C1 対象機能と候補の固定](./tickets/AWOP-17-25-C1.md) | ai-worker-operations-platform | 3 | [依存欄の23件](./tickets/AWOP-17-25-C1.md) |

### R2-W23

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-25-C2 依頼から受領・判断・統合までの通し確認](./tickets/AWOP-17-25-C2.md) | ai-worker-operations-platform | 4 | [AWOP-17-25-C1](./tickets/AWOP-17-25-C1.md)、[AWOP-17-13-C3](./tickets/AWOP-17-13-C3.md) |
| [AWOP-17-25-C3 利用者の境界・改善・構成マップと共通安全確認](./tickets/AWOP-17-25-C3.md) | ai-worker-operations-platform | 4 | [AWOP-17-25-C1](./tickets/AWOP-17-25-C1.md) |
| [AWOP-17-25-C4 Stagingで通常起動したMacの一般Taskを復旧する](./tickets/AWOP-17-25-C4.md) | ai-worker-operations-platform | 3 | [AWOP-17-25-C1](./tickets/AWOP-17-25-C1.md) |
| [AWOP-17-25-C5 Stagingの実S3から削除前の世代を隔離復元する](./tickets/AWOP-17-25-C5.md) | ai-worker-operations-platform | 3 | [AWOP-17-25-C1](./tickets/AWOP-17-25-C1.md) |
| [AWOP-17-25-C6 配布物と運用上の公開条件の照合](./tickets/AWOP-17-25-C6.md) | ai-worker-operations-platform | 3 | [AWOP-17-25-C1](./tickets/AWOP-17-25-C1.md) |

### R2-W24

| 実行単位 | 担当 | 人日 | 先行チケット |
| --- | --- | ---: | --- |
| [AWOP-17-25-C7 公開可否と保留理由を記録する](./tickets/AWOP-17-25-C7.md) | ai-worker-operations-platform | 2 | [AWOP-17-25-C2](./tickets/AWOP-17-25-C2.md)、[AWOP-17-25-C3](./tickets/AWOP-17-25-C3.md)、[AWOP-17-25-C4](./tickets/AWOP-17-25-C4.md)、[AWOP-17-25-C5](./tickets/AWOP-17-25-C5.md)、[AWOP-17-25-C6](./tickets/AWOP-17-25-C6.md) |
