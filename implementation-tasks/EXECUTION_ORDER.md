# 第2フェーズの着手順

[進捗](#進捗) ｜ [実機検証](#実機検証) ｜ [チケット一覧](./PHASE_2.md) ｜ [最初の12件](#r2-w00) ｜ [着手条件](./README.md#着手条件) ｜ [既存機能の決定事項](#既存機能の決定事項) ｜ [第1フェーズの着手順](./phase-1/EXECUTION_ORDER.md)

## 進捗

**261件中239件完了（91.6%）**。残りは通常作業7件と実機検証15件の計22件です。利用者が一連の操作を完了できるかは、[機能間の結合確認](#機能間の結合確認)で追います。

[正式チケット](./README.md#チケットの単位)の状態が `DONE` の実行単位を数えます。親チケットは含めません。PRの作成やマージは別に扱います。各作業の検証範囲は、チケットの確認結果と検証記録に記載します。

| 区切り | 完了 / 全件 | 残り |
| --- | ---: | ---: |
| [R2-W00](#r2-w00) | 12 / 12 | 0 |
| [R2-W01](#r2-w01) | 17 / 17 | 0 |
| [R2-W02](#r2-w02) | 23 / 23 | 0 |
| [R2-W03](#r2-w03) | 31 / 31 | 0 |
| [R2-W04](#r2-w04) | 13 / 13 | 0 |
| [R2-W05](#r2-w05) | 14 / 14 | 0 |
| [R2-W06](#r2-w06) | 17 / 17 | 0 |
| [R2-W07](#r2-w07) | 15 / 15 | 0 |
| [R2-W08](#r2-w08) | 18 / 18 | 0 |
| [R2-W09](#r2-w09) | 19 / 19 | 0 |
| [R2-W10](#r2-w10) | 27 / 27 | 0 |
| [R2-W11](#r2-w11) | 16 / 16 | 0 |
| [R2-W12](#r2-w12) | 8 / 8 | 0 |
| [R2-W13](#r2-w13) | 4 / 4 | 0 |
| [R2-W14](#r2-w14) | 4 / 5 | 1 |
| [R2-W15](#r2-w15) | 1 / 1 | 0 |
| [R2-W16](#r2-w16) | 0 / 1 | 1 |
| [R2-W17](#r2-w17) | 0 / 4 | 4 |
| [R2-W18](#r2-w18) | 0 / 1 | 1 |
| **通常作業の小計** | **239 / 246** | **7** |
| [実機検証](#実機検証) | 0 / 15 | 15 |
| **全体** | **239 / 261** | **22** |

R2-W00の[Mac配布物の事前検証](./17-phase-2/tickets/AWOP-17-07-C1.md)は実装と自動試験を完了しました。R2-W01の[更新ボタンと登録状態の引き継ぎ](./17-phase-2/tickets/AWOP-17-07-C2.md)では、手動更新とタスク受領の競合を隔離環境で確認しました。署名・公証済みDMGでの[初回起動](./17-phase-2/tickets/AWOP-17-07-C4.md)と[手動更新](./17-phase-2/tickets/AWOP-17-07-C5.md)が済むまで、配布と親チケットの受け入れは保留します。

[R2-W01の検証記録とPR](./summaries/2026-12/14/20261214T141706Z-R2-W01-coordinator-attempt-01.md)と、追加で実施した[開発コンテナの結合試験](./summaries/tickets/17-phase-2/AWOP-17-08-C3/20261214T150132Z-coordinator-attempt-01.md)に検証範囲を記載しました。[レビュー後の確認](./summaries/2026-12/14/20261214T162015Z-R2-W01-review-coordinator-attempt-01.md)では、同一セッション内での担当変更の復旧とLinuxの共通単体試験を確認しました。[再レビュー後の確認](./summaries/2026-12/14/20261214T172601Z-R2-W01-review-coordinator-attempt-02.md)では専用DBの応答と描画試験で再ログイン後の保留解除を確認しました。R2-W01の通常作業17件を完了し、[9件のPRをマージして各作業ツリーに取り込みました](./summaries/2026-12/15/20261215T020043Z-R2-W01-merge-coordinator-attempt-01.md)。[実ブラウザでの再ログイン](./17-phase-2/tickets/AWOP-17-01-C6.md)や署名・公証済みDMGでの初回起動は、実機検証で別に追います。

R2-W02は[当初の15件](./summaries/2026-12/15/20261215T033003Z-R2-W02-coordinator-attempt-01.md)に、[マップ履歴と改善提案の結合に関する6件](./summaries/2026-12/15/20261215T050206Z-R2-W02-review-coordinator-attempt-01.md)と[移行前の確定マップを保護する1件](./17-phase-2/tickets/AWOP-17-16-C6.md)を加えました。この22件の成果を[7件のPRでマージし、各作業ツリーに取り込みました](./summaries/2026-12/15/20261215T060623Z-R2-W02-merge-coordinator-attempt-01.md)。 その後、[プロジェクト作成時にリポジトリを指定するAPI](./17-phase-2/tickets/AWOP-17-02-C7.md)を先行作業として追加し、計23件になりました。このAPIは[R2-W03](#r2-w03)の画面とサーバーの変更に合わせて検証しました。

正式チケットの状態を更新したら、該当する一覧の「状態」と、この集計を合わせて更新します。

## 開始の判断

[通常作業246件](#実行単位の一覧)をR2-W00以降の区切りに並べ、[実機検証15件](#実機検証)は別に管理します。R2-W00は先行チケットのない作業です。以降の着手順は実機検証を含む依存関係から計算し、各作業を最も遅い先行チケットの次の段階に置きます。完了済みの作業と同じPRで対応したレビュー修正は、先行作業の後に実施した順で同じ区切りに記録します。通常作業には段階に応じたR2-W番号を付けます。依存関係のない作業の完了を待つ必要はありません。依存欄に親IDがある場合は子の全成果と親の受け入れ確認が必要です。

完了済みの区切りは実績のままにし、追加した14件と未着手の作業は先行成果に合わせて配置しました。[ドラフトPR作成直後の通信断](./17-phase-2/tickets/AWOP-17-24.md)は検査結果の再利用を含むGit操作の確認後、[公開候補の固定](./17-phase-2/tickets/AWOP-17-25-C1.md)は評価の集計を画面まで確認した後です。

着手時は[共通規約](./README.md#着手条件)に従い、未決事項、環境、先行成果、実際の差分と予約を確認します。各チケットの「対応要件」「設計」「対応AC」と既存の動作・テストを照合し、維持する動作と今回変更する範囲を確認します。固定した契約で先行できる試験と、実物が必要な結合・受け入れを分けます。

## 第1フェーズから引き継いだ作業

[引き継ぎ一覧](./phase-1/PHASE_1.md#第2フェーズへの引き継ぎ)の計画見直しは [17-11-C3](./17-phase-2/tickets/AWOP-17-11-C3.md)・[C4](./17-phase-2/tickets/AWOP-17-11-C4.md)、再接続とタイムアウト・再試行は [17-23-C1](./17-phase-2/tickets/AWOP-17-23-C1.md) で確認します。[17-25-C5](./17-phase-2/tickets/AWOP-17-25-C5.md)・[C6](./17-phase-2/tickets/AWOP-17-25-C6.md) で復旧演習の対象版と実測値を記録します。旧チケットを再開する必要はありません。

## 共有ファイルの扱い

[R2-W11](#r2-w11)の[条件別の評価](./17-phase-2/tickets/AWOP-17-10-C14.md)と[検査の実行記録](./17-phase-2/tickets/AWOP-17-14-C33.md)は、共通のスキーマと版情報を順に編集します。後から編集する側が両方の生成結果を検査します。以降も、Runnerの工程、Workflowの結果処理、依存の固定、サーバーの移行一覧を同時に編集せず、先行分を取り込んでから結合します。

依存欄には、実装や受け入れに必要な先行成果を記載します。ファイルが重なるだけなら編集する間だけ予約し、予約を解放した時点で最新の差分を照合します。例えば[登録・置き換え](./17-phase-2/tickets/AWOP-17-06-C3.md)と[Markdown候補の保存](./17-phase-2/tickets/AWOP-17-04-C3.md)は移行一覧を共有しますが、どちらからでも進められます。

- [リポジトリ境界](../detailed-design/architecture/system-architecture.md#2-物理repository境界)と[ADR 0009](../decisions/0009-control-plane-crate-ownership.md)に従います。業務ライブラリ内の処理は所有先で、SQL移行と複数領域をまたぐ確定はControl Planeで扱います。割り当て前に、対象リポジトリの登録先と作業権限を確認します。
- 同一のOpenAPI、スキーマ、移行一覧、画面、依存固定ファイルを同時に予約しません。契約変更は対象の `schemas/catalog.json`、`conformance/v1/`、Rust・TypeScriptの対応する生成物を含めて順に検証します。利用側では承認済みの固定版を採用し、変更が必要なマニフェスト、ロック、生成スナップショットだけを着手前に範囲へ明記します。
- `awop-protocol` で `openapi/`、`schemas/`、`spec/rules/` を変更した場合は、同じチケットで `contract-revision.json` を再生成し、配布物が参照するダイジェストと照合します。
- 変更先の候補やディレクトリは、着手前に対象ファイルと必要なテストへ絞ります。言語別の解析処理を分けて進める場合も、共通の登録処理は一度に1件だけ統合します。既存の作業ツリー、他の担当者による変更も確認します。
- 新しい処理は削除保留、所属、本人の実行許可、復元世代の制限を既存の入口と同じように適用します。特に[AWOP-17-03-C3](./17-phase-2/tickets/AWOP-17-03-C3.md)で確定した制限を[AWOP-17-18-C4](./17-phase-2/tickets/AWOP-17-18-C4.md)と[AWOP-17-19-C3](./17-phase-2/tickets/AWOP-17-19-C3.md)の実経路で再確認します。

## 統合と公開の判定

[Linux CLIのビルドと通信処理](./17-phase-2/tickets/AWOP-17-08-C8.md)を整えてから、配布物の作成、登録、自動起動に進みます。[一般Taskの復旧](./17-phase-2/tickets/AWOP-17-23-C2.md)は隔離した作業ツリーで照合を試験し、[コンテナの再接続](./17-phase-2/tickets/AWOP-17-08-C5.md)で使います。登録から本人の受領、再接続と結果返送までの結合は[ARM64実機](./17-phase-2/tickets/AWOP-17-08-C7.md)で確認します。

| 時点 | 必要な確認 |
| --- | --- |
| 契約と設計 | [未決事項](./PHASE_2.md#判断が残る項目)のうち対象の判断を終え、版と移行方法を固定する。 |
| 機能の受け入れ | 各親の子を統合し、権限・同時更新・再送・障害時の結果を確認する。認可、排他、復旧、外部書込みは実装者以外も確認する。 |
| 公開候補 | [AWOP-17-25-C1](./17-phase-2/tickets/AWOP-17-25-C1.md)で対象版を固定し、[AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md)と[AWOP-17-25-C3](./17-phase-2/tickets/AWOP-17-25-C3.md)で各機能と共通の安全条件を確認する。 |
| 公開前に必須の実環境試験 | [AWOP-17-25-C4](./17-phase-2/tickets/AWOP-17-25-C4.md)のMac一般Task復旧と[AWOP-17-25-C5](./17-phase-2/tickets/AWOP-17-25-C5.md)の実S3からの隔離復元は両方必要。ローカルの試験だけでは代替できない。 |
| 配布と運用 | [AWOP-17-25-C6](./17-phase-2/tickets/AWOP-17-25-C6.md)でSEC-01〜04、復旧、性能・容量の判断を照合する。Macの正式リリース・署名・公証・DMG生成と検証はローカルMacで行う。 |
| 提供目標 | [AWOP-17-13](./17-phase-2/tickets/AWOP-17-13.md)の専門性は通常手順と分けて達成範囲を報告する。[AWOP-17-17](./17-phase-2/tickets/AWOP-17-17.md)の一部未対応や[AWOP-17-24](./17-phase-2/tickets/AWOP-17-24.md)の未完了だけで公開は止めない。AMD64の成果物は作成し、動作は未検証と明記する。 |
| 可否判定 | [AWOP-17-25-C7](./17-phase-2/tickets/AWOP-17-25-C7.md)で[公開条件](../requirements/11-release-plan.md#195-feature-freezeとrelease-readiness)と照合する。判定後の本番公開は別途承認を受ける。 |

### 管理画面のDNSを準備する時期

**R2-W09で[通常画面と管理画面の結合試験](./17-phase-2/tickets/AWOP-17-19-C17.md)に合格したら、利用者にDNSの準備を案内します。** 開発中と隔離試験では本番DNSを使いません。

本番で初めてHTTPSと管理者ログインを確認する日から逆算し、DNSの反映時間を見込んで連絡します。`admin.awop.app` の既存設定、通常画面と同じ本番VPSの接続先、設定するレコード、作業日と影響を伝えます。実際の変更と公開には別途承認が必要です。[公開準備の手順](../detailed-design/infrastructure/README.md#管理画面の公開準備)に沿って、管理画面の証明書、管理者認証と通常画面からの分離を確認します。

## 機能間の結合確認

- [未確認の条件](./17-phase-2/tickets/AWOP-17-10-C18.md)は、切断後の次の実行とTask詳細に同じ不足事項が残り、根拠を得て再評価した後にだけ解消することを確認します。
- [検査の再利用](./17-phase-2/tickets/AWOP-17-14-C36.md)は、修正前後に実行した検査と合格を引き継いだ検査を照合し、手動・自動とも古い記録ではGit操作に進まないことを確認します。
- [評価の測定](./17-phase-2/tickets/AWOP-17-18-C18.md)は、上の2項目で保存した判定と検査の記録を使い、根拠の失効前後に改善解析の照会と画面の件数を照合します。

AWOP管理者の[共通契約](./17-phase-2/tickets/AWOP-17-19-C12.md)に沿って、[登録と復旧](./17-phase-2/tickets/AWOP-17-19-C13.md)と[管理用ログイン](./17-phase-2/tickets/AWOP-17-19-C16.md)を[管理操作の認可](./17-phase-2/tickets/AWOP-17-19-C14.md)でつなぎ、[Webの画面](./17-phase-2/tickets/AWOP-17-19-C15.md)から[2つのホストの動作](./17-phase-2/tickets/AWOP-17-19-C17.md)を確認します。問い合わせと本体の改善は [AWOP-17-19-C4](./17-phase-2/tickets/AWOP-17-19-C4.md)、[AWOP-17-19-C5](./17-phase-2/tickets/AWOP-17-19-C5.md)、[AWOP-17-19-C9](./17-phase-2/tickets/AWOP-17-19-C9.md) と結合し、[親の統合確認](./17-phase-2/tickets/AWOP-17-19.md)で2種類の管理者と権限の失効を検証します。新規提案時のIssue作成、AIの初回優先度、採用時のIssue維持、見送り時に該当Issueと報告チケットを閉じる処理を確認します。

各区切りで、変更した機能を呼び出す側と、その結果を使う側を一緒に動かします。たとえばRunnerの置き換えでは、画面で選んだ旧IDが登録時にだけ失効し、再読込後も新しい登録だけが有効であることを確かめます。競合や通信断が起きたときは、再試行後の表示と実際の保存状態を照合し、二重登録や他人の登録への影響がないことも確認します。

PRと[検証記録](./17-phase-2/README.md#検証記録)には、組み合わせた版、操作、期待した結果と実際の結果、未確認の区間と次の確認先を残します。契約試験や代替データで先行した区間は、実装が揃った最初の区切りで実際の呼び出し元から再確認します。対象の受け入れ条件に必要な結合が未確認なら、[該当チケットの完了を保留します](./README.md#5-受け入れ条件をevidenceで確認する)。

### 担当変更の追補契約を取り込んだ後の確認

[公開契約の追補](./17-phase-2/tickets/AWOP-17-01-C5.md)を含むProtocol #29のマージ版 `1a96ddc2e9` に、Control PlaneとWebの固定依存を揃えました。[契約の照合と専用DBを使った結合試験](./summaries/tickets/17-phase-2/AWOP-17-01/20261215T020043Z-coordinator-attempt-04.md)で、担当変更の応答が消失した後の照会と再ログインを確認しました。

- [x] [Control Plane担当](./17-phase-2/tickets/AWOP-17-01-C2.md)は`crates/awop-control-plane/Cargo.toml` と `Cargo.lock` の依存を取り込み済みのコミットに固定する。`crates/awop-control-plane/contracts/operations.json` を更新して契約版と照合する。Control Plane #200と#201の依存差分を突き合わせ、既存の操作、未実装の操作、担当変更の応答をHTTP試験で確認する。
- [x] [Web担当](./17-phase-2/tickets/AWOP-17-01-C3.md)は同じコミットに `package.json` と `package-lock.json` を固定し、配布物の契約版・公開型・検証関数を突合する。専用DBの実応答で通常照会と再ログイン後の画面を確認し、両リポジトリの採用版と試験結果を記録する。

### R2-W03で使う共通ライブラリ

構成マップと業務処理が同じ権限・契約を使うように、[Repository Map](https://github.com/awop-work/awop-repository-map/pull/5)、[Workflow](https://github.com/awop-work/awop-workflow/pull/5)、Control Planeの順に依存を更新しました。先行する2件の変更先はそれぞれ `Cargo.toml` と `Cargo.lock` です。先行2件はマージ済みです。[依存の固定と結合試験](./summaries/2026-12/15/20261215T065836Z-R2-W03-dependencies-coordinator-attempt-01.md)に各リポジトリの採用版を記録しました。

Control Planeではルートと `crates/awop-control-plane/` の `Cargo.toml`、ルートの `Cargo.lock`、`.cargo/config.toml`、`vendor/` の3ライブラリの生成スナップショットを作業ブランチで揃えました。履歴の移行を適用した専用DBで、マップの保存から履歴API、画面のリンク表示まで再確認しました。

同じ版の公開契約からサーバーの `crates/awop-control-plane/contracts/operations.json` を更新し、`crates/awop-control-plane/tests/http_contract.rs` で既存117操作と追加20操作を照合しました。[受領・候補・優先度](./17-phase-2/tickets/AWOP-17-09-C1.md)と[顧客報告・受付](./17-phase-2/tickets/AWOP-17-19-C2.md)の追加分は、処理の実装までHTTP 501を返します。依存更新だけで後続の機能を完了にはしません。

### R2-W14とR2-W15の確認結果と引き継ぎ

[R2-W14の2件とR2-W15の1件の検証記録](./summaries/2026-12/23/20261223T092328Z-R2-W14-W15-coordinator-attempt-01.md)に、Task詳細と次の指示の照合、修正指示の再送、改善解析の集計と表示、復元試験の結果をまとめました。検証の根拠を1件取り消すと、正誤を確認できた判定は5件中4件から3件に変わり、元の未確認は6件中1件のままでした。

[再送の追加検証](./summaries/tickets/17-phase-2/AWOP-17-10-C19/20261224T112739Z-coordinator-attempt-01.md)では、送信直後の応答が届かず、続く照会も一時的に失敗した場合を調べました。復旧後に本人が再送を選ぶと、初回と同じ操作IDと本文で送信できました。権限や対象が変わった場合は保留を破棄することも確認し、[C18](./17-phase-2/tickets/AWOP-17-10-C18.md)と[追補のC19](./17-phase-2/tickets/AWOP-17-10-C19.md)を完了と判定しました。

[送信中の再読み込みの検証](./summaries/tickets/17-phase-2/AWOP-17-10-C20/20261224T120426Z-coordinator-attempt-01.md)では、初回送信と手動再送のどちらも、画面が先に戻ったときに重ねて送信できないことを確認しました。応答が届かなかった場合も、本人が再送を選ぶまで送信は増えませんでした。[C20](./17-phase-2/tickets/AWOP-17-10-C20.md)を完了とし、C19の完了条件も再確認しました。

R2-W14の[ドラフトPR作成直後の通信断](./17-phase-2/tickets/AWOP-17-24.md)は、[Git操作とTask完了](./17-phase-2/tickets/AWOP-17-14.md)の受け入れと[セッション失効の実環境確認](./17-phase-2/tickets/AWOP-17-22-C4.md)を待っています。R2-W16の[候補版の固定](./17-phase-2/tickets/AWOP-17-25-C1.md)も先行チケットの完了まで保留します。

### R2-W13の確認結果と引き継ぎ

[4件の検証記録](./summaries/2026-12/22/20261222T144747Z-R2-W13-coordinator-attempt-01.md)に、検査の実行回数、再送と失効、独立検証の集計結果をまとめました。[構造レビュー](./summaries/2026-12/22/20261222T124302Z-AWOP-17-R2-W13-structure-slot-1-attempt-01.md)では、修正履歴と検査記録の扱いをリポジトリ間で照合しました。

[R2-W14](#r2-w14)では、Task詳細での未達・未確認の表示、独立した検証記録の保存と集計結果の照会、下書きPR作成直後の通信断の実機確認を扱います。実機確認の前に、[配布ビルドの修正](https://github.com/awop-work/awop-ops/pull/12)とStagingで動作している版を確認してください。

### R2-W12の確認結果と引き継ぎ

[8件の検証記録](./summaries/2026-12/22/20261222T084750Z-R2-W12-coordinator-attempt-01.md)に、各リポジトリの変更と試験結果をまとめました。修正の影響を受けない検査について、元の合格記録と照合できた結果だけを再利用します。

[この区切りのPR 7件](./summaries/2026-12/22/20261222T115803Z-R2-W12-merge-coordinator-attempt-01.md)をすべてマージしてからR2-W13に着手しました。WebのStagingへの自動配布は成功しました。Control Planeは復旧設定を読み込めず、配布前のビルドで停止しました。[Ops #12](https://github.com/awop-work/awop-ops/pull/12) にビルド設定と回帰試験をまとめました。

[改善提案の採否と結果照会](./17-phase-2/tickets/AWOP-17-19-C9.md)は管理ホストに限って転送します。隔離した環境で画面と経路を確認しました。実際のIssueの作成や終了、運用環境での保存・復元は行っていません。

### R2-W11の確認結果と引き継ぎ

[当初の9件の検証記録](./summaries/2026-12/22/20261222T043615Z-R2-W11-coordinator-attempt-01.md)に、固定した依存版と確認範囲をまとめました。手動開始と通常中止、統合後の増分反映、復旧時の実行・結果の対応、改善提案の集約、削除を反映した復元を確認しました。評価結果を引き継ぐ2件は公開契約までが対象です。

レビュー後の[追加7件の検証記録](./summaries/2026-12/22/20261222T060709Z-R2-W11-review-coordinator-attempt-01.md)に、再現条件と修正結果をまとめました。[Web](./17-phase-2/tickets/AWOP-17-14-C41.md)と[受領CLI](./17-phase-2/tickets/AWOP-17-14-C40.md)で、選んだリポジトリと検証版の1件だけが下書きPRまで進みます。2件とも変更した場合は、[両方の統合を確認してから後続作業を開始](./17-phase-2/tickets/AWOP-17-14-C39.md)できました。

[負荷試験](./17-phase-2/evidence/AWOP-17-21-C4.md)では、集中時に別プロジェクトの開始と安全停止の確認が遅くなりました。B-09の本番容量と上限値は引き続き未確定です。

[公開用の設定と5経路の試験](./17-phase-2/tickets/AWOP-17-22-C5.md)では、Runner の停止報告・取り込み確認と管理画面の問い合わせ一覧・詳細・履歴を隔離環境で確認しました。[検証した構成](./17-phase-2/tickets/AWOP-17-22.md#公開用の5経路の検証)と公開候補の版を固定時に照合します。追加した[改善提案の一覧・詳細と問い合わせの移動](./17-phase-2/tickets/AWOP-17-22-C6.md)も[公開候補](./17-phase-2/tickets/AWOP-17-25-C1.md)で再検査します。

[この区切りのPR 8件](./summaries/2026-12/22/20261222T074047Z-R2-W11-merge-coordinator-attempt-01.md)をすべてマージしてからR2-W12に着手しました。Control PlaneとWebのStagingへの自動配布も、両PRのマージコミットで成功しました。

### R2-W10の確認結果と引き継ぎ

[結合試験の記録](./summaries/2026-12/21/20261221T032102Z-R2-W10-integration-coordinator-attempt-01.md)に、再現条件と検証結果をまとめています。

レビューで追加した停止報告の再照合は、R2-W10の先行作業を終えてから[Runner](./17-phase-2/tickets/AWOP-17-23-C10.md)と[サーバー](./17-phase-2/tickets/AWOP-17-23-C11.md)で修正しました。[再試験](./summaries/2026-12/21/20261221T152515Z-R2-W10-reconnect-review-coordinator-attempt-01.md)では再開前に再び切断しても旧報告を残し、現接続の照合後に一度だけ再開できました。

着手時点の[未マージPR 6件](./summaries/2026-12/22/20261222T015350Z-R2-W10-merge-coordinator-attempt-01.md)をすべて取り込み、Staging の自動配布成功を確認してから R2-W11 に着手しました。

| 操作 | 確認できたこと | 次に確認すること |
| --- | --- | --- |
| お知らせを開く | サーバーの応答をWebで読み、本人だけが既読位置を更新できることを確認しました。 | 実際の端末を使う検証は実機検証のチケットで扱います。 |
| 管理画面で報告を開く | 専用DBの詳細と履歴をWebで表示し、権限を失った後は閲覧できないことを確認しました。 | 報告を別の提案へ移す処理ができた段階で、移動後の履歴と件数を確認します。 |
| 中断した作業を再開する | 同じRunnerの停止と作業記録を照合し、2リポジトリ分の提出先と予約を引き継ぎました。実行が30分で期限切れになった場合も、条件を満たすときだけ初回後に最大3回再試行します。 | [ドラフトPR作成直後の通信断](./17-phase-2/tickets/AWOP-17-24.md)はStagingで別途確認します。 |
| 混雑時に受領・停止する | 解析の予約が集中しても別のプロジェクトで受領でき、上限に達したときは理由と再試行時刻を確認できました。生存確認、取り消し、結果の受信も処理完了まで確認しました。 | 実測値と本番で採用する上限は分けて管理します。 |
| 提出先への取り込みを確認する | 通信が戻った後の再確認と、応答が消えた後の再送を確認しました。複数のリポジトリを変更したときは、すべての確認が終わるまで後続のチケットを受領できません。 | ドラフトPR作成直後の通信断は、[Stagingでの検証](./17-phase-2/tickets/AWOP-17-24.md)で扱います。 |

### R2-W09の確認結果と引き継ぎ

[結合試験の記録](./summaries/2026-12/19/20261219T184258Z-R2-W09-integration-coordinator-attempt-01.md)に、組み合わせた版と検証方法、試験用データを使った区間をまとめました。前回までに完了した[旧受領の確認](./17-phase-2/tickets/AWOP-17-14-C16.md)を含む13件に、[通信断が続く場合の復旧](./17-phase-2/tickets/AWOP-17-10-C11.md)、[通常復旧の認証条件](./17-phase-2/tickets/AWOP-17-10-C12.md)、[再開時の本人確認](./17-phase-2/tickets/AWOP-17-10-C13.md)、[提出先と検証記録の照合](./17-phase-2/tickets/AWOP-17-14-C22.md)を加え、17件が完了しました。通信断、再認証と提出先の変更については[最終版の結合試験](./summaries/2026-12/20/20261220T043434Z-R2-W09-integration-coordinator-attempt-02.md)に記録しました。

レビューで判明した[変更なしで完了した後の受領](./17-phase-2/tickets/AWOP-17-16-C10.md)と[改善提案を採用した後の削除と復元](./17-phase-2/tickets/AWOP-17-18-C13.md)を修正し、全19件が完了しました。[修正前後の検証記録](./summaries/2026-12/20/20261220T163446Z-R2-W09-review-coordinator-attempt-01.md)に、専用DBで確認した範囲をまとめました。

招待の確認コードを同時に求めたときの二重送信を防ぐ処理を検証し、7件のPRをマージしました。サーバー、Webの順にStagingへの配布が成功しました。[マージと配布の記録](./summaries/2026-12/20/20261220T191502Z-R2-W09-merge-coordinator-attempt-01.md)

| 操作 | 確認できたこと | 次に確認すること |
| --- | --- | --- |
| 再承認後に作業を再開する | Webと受領時のCLIから同じRunnerに依頼。計画の版と停止記録を照合し、[再開の応答が消えた場合](./17-phase-2/tickets/AWOP-17-10-C11.md)も新しい実行は1件。通常の再開と再送は現在の接続で本人を再確認 | 同じプロジェクトで作業の予約が変わったときは競合を再判定するまで停止 |
| PRの提出先を照合する | 受領・再選択・再開時に提出先と版を記録。手動・自動の開始前に検証結果と照合し、古い結果や不足した根拠は拒否 | [別の提出先への審査記録の作成、取り込みの照会から完了まで](./17-phase-2/tickets/AWOP-17-14-C5.md) |
| 自動修正と工程別の記録 | 新しい実行に修正履歴を引き継ぎ、古い許可を拒否。サーバーは工程別の記録を受理結果と一緒に保存 | 受信側の導入後にRunnerからの送信を有効にし、[実機で確認](./17-phase-2/tickets/AWOP-17-13-C6.md) |
| マップの更新前に受領する | サーバーが参照するawop-workflow #12の版を `8f245df8f4da` に固定。[受領時の競合判定と再送、統合確認、安全停止](./summaries/2026-12/20/20261220T142405Z-R2-W09-integration-coordinator-attempt-04.md)を専用DBで確認。変更なしの完了後は検証・評価と予約の解放を照合し、次の作業を受領できる | 取り込み時にコミットが変わった場合は、参照版を揃えて再検証 |
| 改善提案を採用する | 同時に採用しても非公開の依頼は1件。承認したテストの失敗と成功が履歴に残る。採用後にプロジェクトを削除した場合、復元時にはその提案と依頼を除外し、他のプロジェクトの記録を保つ | [提案から検証までの統合確認](./17-phase-2/tickets/AWOP-17-18.md) |
| AWOPへの報告を確認する | 参加中の報告者だけが「お知らせ」で受付日時を確認。通常画面と管理画面の認証を分離 | [管理画面の問い合わせ](./17-phase-2/tickets/AWOP-17-19-C4.md)と[本番DNSの準備](#管理画面のdnsを準備する時期) |
| コードグラフの項目を選択する | 選択後も閲覧位置と関係の向きを保持。追加通信なしで描画時間を短縮 | [高負荷時の処理と安全性](./17-phase-2/tickets/AWOP-17-21-C2.md) |

### R2-W08の確認結果と引き継ぎ

[初回の結合試験](./summaries/2026-12/19/20261219T011944Z-R2-W08-integration-coordinator-attempt-01.md)で12件を確認し、[初回レビューの修正](./summaries/2026-12/19/20261219T021652Z-R2-W08-review-coordinator-attempt-01.md)で4件を追加しました。その後、[未解決参照の扱い](./summaries/2026-12/19/20261219T030556Z-R2-W08-re-review-coordinator-attempt-01.md)と[Rustの標準名の判定](./summaries/2026-12/19/20261219T035719Z-R2-W08-rust-prelude-coordinator-attempt-01.md)を修正しました。増分解析の関連3件は、同じ版で受け入れ条件を再確認してから完了数に戻しました。修正分を含めて18件が完了しました。

[5件のマージとStaging配布](./summaries/2026-12/19/20261219T054310Z-R2-W08-merge-coordinator-attempt-01.md)を確認しました。サーバーの配布成功後にWebをマージし、Webの配布も完了しました。

| 操作 | 確認できたこと | 次に確認すること |
| --- | --- | --- |
| 自動修正を再開する | 5件が保留でも次の照会で6件目だけを再開。重複送信を防ぎ、承認と実行枠の解放後に先頭も再開 | [Runnerで新しい実行に修正履歴を引き継ぐ](./17-phase-2/tickets/AWOP-17-10-C9.md) |
| 担当チケットを開く | 模擬APIで初回の一覧と個別照会を両方遅らせても、表示後の新着は未読。表示前に確認できた位置までを一度だけ既読に更新 | [本人だけへの配信と既読位置の保存](./17-phase-2/tickets/AWOP-17-12-C2.md)と[実機の同期](./17-phase-2/tickets/AWOP-17-12-C4.md) |
| 選んだ提出先にPRを取り込む | 発行済みの命令から2リポジトリの結果を保存。変更なしの根拠と変更分の統合がすべて揃うと一度だけ後続を解放。照会不能と統合の確認待ちも区別 | [受領時の記録、本人の照合と自動照会](./17-phase-2/tickets/AWOP-17-14-C5.md) |
| 構成マップを更新する | ローカルGitで、外部や動的な呼び出しが残っても確定した依存の変更を反映。参照の解決に使っただけのファイルは更新対象から除外。別モジュールの同名関数を区別し、内部参照の欠落や曖昧さがあれば更新を保留 | [通常起動時のマップ取得、保存から履歴表示まで](./17-phase-2/tickets/AWOP-17-16-C4.md) |
| 改善提案をまとめる | 内容が重なる2件の報告を、出典3件を持つ1提案として表示。改善を適用した版での再発を識別 | [採用後に依頼を1件だけ作成](./17-phase-2/tickets/AWOP-17-18-C7.md) |
| 管理画面を使う | 仮想認証器、専用DBとブラウザーで登録と再試行、ログイン、AI提案の閲覧と権限解除後の2タブを確認 | [同じサーバーで通常画面と管理画面の入口を分離](./17-phase-2/tickets/AWOP-17-19-C17.md)。[報告の移動](./17-phase-2/tickets/AWOP-17-19-C5.md)と[Issueの操作](./17-phase-2/tickets/AWOP-17-19-C9.md)はサーバー実装後に再確認 |
| 解析中に別の作業を始める | [別プロジェクトの受領と開始、生存通知の保存、停止とグラフの再描画を計測](./17-phase-2/evidence/AWOP-17-21-C1.md) | [待ち時間の内訳](./17-phase-2/tickets/AWOP-17-21-C2.md)と[改善後の比較](./17-phase-2/tickets/AWOP-17-21-C4.md) |

### R2-W07の確認結果と引き継ぎ

[5件のマージとStaging配布](./summaries/2026-12/18/20261218T182649Z-R2-W07-merge-coordinator-attempt-01.md)を確認しました。サーバーに続いてWebを配布しました。

[結合試験と対象PR](./summaries/2026-12/18/20261218T160704Z-R2-W07-integration-coordinator-attempt-01.md)に、各試験で使った版と未確認の区間を記録しました。[レビュー後の修正と再検証](./summaries/2026-12/18/20261218T165441Z-R2-W07-review-coordinator-attempt-01.md)では、連携を解除した後の停止と、再開位置を失った場合の再予約を確認しました。

| 操作 | 確認できたこと | 次に確認すること |
| --- | --- | --- |
| WebやCLIでチケットを引き受ける | 本人と実行枠を確認し、同時受領や応答消失の後も保存した結果を照会できる | [実機での受領から結果表示まで](./17-phase-2/tickets/AWOP-17-08-C7.md) |
| コンテナを再起動する | 個人導入と共通イメージで、登録と作業状態が一致したときだけ再開。停止中の更新や登録解除の再試行でも新規受領はない | [翌日に同じコンテナを起動したときのWeb表示](./17-phase-2/tickets/AWOP-17-08-C7.md) |
| 変更範囲を再承認する | 同じ停止記録からの再開は1回。画面は開始結果が分かるまで再操作を受け付けない | [新しい実行の本人と提出先を確認し、別タブや再読み込み後も同じ停止記録を照会](./17-phase-2/tickets/AWOP-17-11-C4.md) |
| PRを選んだ提出先に取り込む | ローカルのGitと模擬HTTPで差分や取り消しを照合。実際のサーバーでは対話用CLIの認証が必要なため、自動照会は通らない | [専用の照会とRunnerの接続](./17-phase-2/tickets/AWOP-17-14-C5.md)から[完了判定](./17-phase-2/tickets/AWOP-17-14-C4.md)までを実HTTPで確認 |
| 改善解析を予約する | 応答が消えた場合も、連携が失効してRunnerから報告できない場合も、停止理由を保存。停止を確認してから別の作業を開始 | [重複する提案と出典の保存](./17-phase-2/tickets/AWOP-17-18-C6.md) |
| 管理者がAI提案を閲覧する | 管理用パスキーでログインし、権限を外すと一覧も詳細も取得できないことを専用DBと仮想認証器で確認 | [管理画面](./17-phase-2/tickets/AWOP-17-19-C15.md)から[通常用と管理用の接続先を分けて試験](./17-phase-2/tickets/AWOP-17-19-C17.md) |

### R2-W06の確認結果と引き継ぎ

[6件のマージとStaging配布](./summaries/2026-12/18/20261218T142927Z-R2-W06-merge-coordinator-attempt-01.md)を終えました。サーバー、Webの順で配布し、GitHub Actionsで両方の成功を確認しました。

[レビュー後の結合確認](./summaries/2026-12/18/20261218T091701Z-R2-W06-review-coordinator-attempt-01.md)では、Runner側に試験用の記録を用意していたため、通常の評価結果を照合できない不具合を見落としました。[再レビュー後の試験](./summaries/2026-12/18/20261218T124432Z-R2-W06-review-coordinator-attempt-02.md)では、新規受領と本人が提出先を確認した旧受領のそれぞれで、サーバーが受理した結果と同じ記録を使いました。手動・自動とも、ローカルのGitへのコミットとプッシュ、模擬GitHubでのドラフトPR作成まで確認しました。

停止後の再開は専用DBで別に検証しました。新しい実行に本人と提出先を引き継ぎ、改めて検証・評価した後にコミットの命令を取得できました。レビューで追加した8件は依存順にR2-W07からR2-W10に計上しています。

[今回の結合試験とPR](./summaries/2026-12/18/20261218T060942Z-R2-W06-integration-coordinator-attempt-01.md)では、R2-W06の残り13件と、R2-W07の[受領と提出先の照合](./17-phase-2/tickets/AWOP-17-14-C9.md)、[CLIの利用申請](./17-phase-2/tickets/AWOP-17-14-C11.md)、[Webでの許可と取消し](./17-phase-2/tickets/AWOP-17-14-C12.md)を確認しました。WebとCLIのどちらで受領しても、[調査結果の反映](./summaries/tickets/17-phase-2/AWOP-17-05-C4/20261218T060419Z-coordinator-attempt-01.md)で実装チケットのIDと担当者は変わりません。

提出先を変更すると、以前の検証結果ではGit操作を開始できません。[変更後の再検証と評価](./17-phase-2/tickets/AWOP-17-14-C7.md)が完了するまでは、変更した提出先へのPR作成を保留します。管理者のパスキー認証は仮想認証器で確認しました。[台帳と管理操作の認可](./17-phase-2/tickets/AWOP-17-19-C14.md)への接続はR2-W07で検証しました。

### R2-W05の確認結果と引き継ぎ

R2-W05で確認した15件のうち、[報告前の元提案を訂正するAPI](./17-phase-2/tickets/AWOP-17-19-C18.md)は、[報告・受付の契約](./17-phase-2/tickets/AWOP-17-19-C2.md)だけに依存します。着手順ではR2-W03に1件、R2-W05に残り14件を計上しました。

[各PRの対象版と検証記録](./summaries/2026-12/17/20261217T163300Z-R2-W05-integration-coordinator-attempt-01.md)には、先行して対応した下書きと一括再解析の5件も含みます。依存順の一覧では、このうち2件をR2-W06、3件をR2-W07に計上しています。

[レビュー後の結合確認](./summaries/2026-12/18/20261218T013744Z-R2-W05-review-coordinator-attempt-01.md)で、[追加変更の申請を再送する処理](./17-phase-2/tickets/AWOP-17-11-C7.md)をR2-W06に、[再接続後の下書きの復元](./17-phase-2/tickets/AWOP-17-04-C10.md)と[別の相談の承認](./17-phase-2/tickets/AWOP-17-04-C11.md)をR2-W08に追加しました。

[マージとStaging配布の記録](./summaries/2026-12/18/20261218T031004Z-R2-W05-merge-coordinator-attempt-01.md)に、7件の取り込み先とサーバー・Webの配布結果をまとめました。

| 利用者の操作 | 確認した結果 | 次の確認 |
| --- | --- | --- |
| Markdownの残りの下書きから相談する | [専用DBとWebの通信処理](./summaries/2026-12/18/20261218T013744Z-R2-W05-review-coordinator-attempt-01.md)で、元の依頼を承認した後、別の相談を開き直して個別に承認できることを確認。作成後にRunnerが再接続した場合も、引き継いだ結果を保存し、先の承認を維持 | [依頼の承認から計画まで](./17-phase-2/tickets/AWOP-17-04.md)を、Webと両CLIから同じサーバーに接続して確認 |
| 2つのリポジトリを一括再解析する | [両順序での確定](./summaries/tickets/17-phase-2/AWOP-17-15-C11/20261217T163042Z-coordinator-attempt-01.md)に成功。途中で対象自身が変わった下書き、古い版と権限失効時は拒否 | [構成マップの履歴](./17-phase-2/tickets/AWOP-17-15.md)を開いたまま、別の対象を確定したときの表示を照合 |
| チケットの優先度を変え、実行先を選んで引き受ける | ブラウザーと模擬APIで並びの更新、権限失効、応答消失後の照会を確認 | [サーバーでの受領](./17-phase-2/tickets/AWOP-17-09-C4.md)と[2人・2台での同時操作](./17-phase-2/tickets/AWOP-17-09-C7.md) |
| 追加の変更を申請し、承認後に作業を再開する | [Runner](./17-phase-2/tickets/AWOP-17-11-C5.md)の停止と再起動後の照合、[未到達・応答消失時の再送](./17-phase-2/tickets/AWOP-17-11-C7.md)、[両CLIの工程実行](./17-phase-2/tickets/AWOP-17-13-C3.md)を模擬環境で確認 | [申請の受付と再開](./17-phase-2/tickets/AWOP-17-11.md)を実際の認可と照合 |
| 自動修正が上限に達する | [専用DB](./17-phase-2/tickets/AWOP-17-10-C2.md)で検証と評価の失敗を通算し、3回修正した後は次を予約しないことを確認 | [再指示の確定](./17-phase-2/tickets/AWOP-17-10-C3.md)と[別の実行への引き継ぎ](./17-phase-2/tickets/AWOP-17-10-C9.md) |
| AWOPへの報告を訂正・取消しする | [専用画面](./17-phase-2/tickets/AWOP-17-19-C7.md)から模擬APIで報告内容を再確認し、取消しと受付が重なった場合を確認 | [報告の保存、収集と取消し](./17-phase-2/tickets/AWOP-17-19-C3.md)を実際のDBで照合 |

[PRの提出先](./summaries/tickets/17-phase-2/AWOP-17-14-C1/20261217T163300Z-coordinator-attempt-01.md)、[担当者への通知](./17-phase-2/tickets/AWOP-17-12-C1.md)、[管理用アカウント](./17-phase-2/tickets/AWOP-17-19-C12.md)は共通APIの定義と入力検査を確認しました。サーバーでの保存、配信、本人確認は後続です。

### R2-W04の確認結果と引き継ぎ

[運用コマンドの確認](./17-phase-2/tickets/AWOP-17-03-C8.md)では、添付の消去待ちが残る間は台帳を確定せず、復旧後に同じコマンドで確定できることを確認しました。[復元先の世代と添付の検査](./17-phase-2/tickets/AWOP-17-20-C5.md)は後続です。

[レビュー後の確認](./summaries/2026-12/17/20261217T065241Z-R2-W04-review-coordinator-attempt-01.md)では、[AWOP-17-03-C7](./17-phase-2/tickets/AWOP-17-03-C7.md)で削除中の添付を保護し、[AWOP-17-10-C8](./17-phase-2/tickets/AWOP-17-10-C8.md)で停止した実行の再利用を防ぎ、[AWOP-17-19-C11](./17-phase-2/tickets/AWOP-17-19-C11.md)で問い合わせの表示を更新しました。先行成果に基づき、3件は[R2-W05](#r2-w05)に計上しています。

R2-W04時点では、停止後の追加3回の修正は未確認でした。[本人の指示と実行の確定](./17-phase-2/tickets/AWOP-17-10-C3.md)と[新しい実行への引き継ぎ](./17-phase-2/tickets/AWOP-17-10-C9.md)を組み合わせ、[R2-W09の結合試験](#r2-w09の確認結果と引き継ぎ)で再停止と古い結果の拒否を確認しました。[別のブラウザから指示する実機検証](./17-phase-2/tickets/AWOP-17-10-C6.md)は別に行います。

[通常作業13件](#r2-w04)の確認を終えました。[対象PRと結合試験](./summaries/2026-12/17/20261217T015839Z-R2-W04-coordinator-attempt-01.md)に使用した版と確認範囲を記録しています。Runnerの重い作業は1台1件、秘密情報の検査は初期値2件で、所有者が1〜4件に設定します。Linuxの常駐受領は[起動処理](./17-phase-2/tickets/AWOP-17-08-C5.md)で接続します。

[6件のPRをマージして取り込み、サーバーとWebのStaging配布を確認しました](./summaries/2026-12/17/20261217T113905Z-R2-W04-merge-coordinator-attempt-01.md)。

[Stagingでのログイン復帰と失効](./17-phase-2/tickets/AWOP-17-22-C4.md)は実機検証で追跡します。通常作業の完了数には含めていません。

### R2-W03の確認結果と引き継ぎ

当初の27件に[レビュー後の修正3件](./summaries/2026-12/16/20261216T083207Z-R2-W03-review-coordinator-attempt-01.md)を加え、計30件を確認しました。組み合わせた版と試験条件は[結合確認の記録](./summaries/2026-12/15/20261215T170533Z-R2-W03-integration-coordinator-attempt-01.md)にまとめました。[Macでの調査用の隔離と進捗の再確認](./summaries/2026-12/16/20261216T001834Z-R2-W03-integration-coordinator-attempt-02.md)も行いました。以下の実機検証と後続の結合確認は残っています。 上の進捗表には、[R2-W05で対応した訂正API](#r2-w05の確認結果と引き継ぎ)も依存順で加えています。

3件とも元の作業が終わった後に、同じPRで修正・再検証しました。[着手順の一覧](#r2-w03)では元の作業と同じ先行成果を示し、修正対象の版と確認結果を各チケットに記載しています。

[7件のPRをマージして取り込み、サーバーとWebのStaging配布を確認しました](./summaries/2026-12/16/20261216T112526Z-R2-W03-merge-coordinator-attempt-01.md)。

[Protocol #31](https://github.com/awop-work/awop-protocol/pull/31) はマージ済みです。後続の作業でサーバーとWebの依存をこの版に固定し、通知の入出力と操作一覧を照合します。受領APIの接続時は [Workflow #6](https://github.com/awop-work/awop-workflow/pull/6) の確定版で、別プロジェクトの本人の待機を含めて一覧と受領の一致を再確認します。

| 操作 | 確認した範囲 | 次の確認 |
| --- | --- | --- |
| 招待から参加し、GitHubと連携する | 模擬メールと専用DBで招待の二重受諾を防止。本人とAppを模擬し、[新規作成・既存への追加](./17-phase-2/tickets/AWOP-17-02-C4.md)と初回解析予約を確認 | 実際のGitHub Appでの認証と解析完了 |
| Runnerを置き換える | [旧IDの失効](./17-phase-2/tickets/AWOP-17-06-C3.md)を専用DBで確認。Webの発行と一覧の更新は模擬APIで検証 | [実機で登録して旧IDだけが失効すること](./17-phase-2/tickets/AWOP-17-06-C6.md) |
| 依頼を作り、調査から実装へ進める | 模擬APIで[選択・訂正と下書き再開](./17-phase-2/tickets/AWOP-17-04-C5.md)を確認。別の試験で[両CLIからの調査と更新案の返却](./17-phase-2/tickets/AWOP-17-05-C2.md)を確認 | [結果の保存と受領の再判定](./17-phase-2/tickets/AWOP-17-05-C4.md)、[通常の実行時の通信制限](./17-phase-2/tickets/AWOP-17-08-C10.md) |
| 構成マップで参照をたどる | [13言語](./17-phase-2/tickets/AWOP-17-17.md)のソース例から宣言と参照を抽出し、保存した版ごとの表示を確認。特定できない参照は未解決のまま保持 | 実際に登録した端末とプロジェクトでの解析 |
| バックアップの失敗を知る | [専用DBと模擬メール](./17-phase-2/tickets/AWOP-17-20-C3.md)で重複通知を防止。APIの応答を[Webに表示](./17-phase-2/tickets/AWOP-17-20-C9.md)し、開発チームから外れた後は内容が消えることを確認 | 実際の保存先とメールを使う運用確認 |
| 受領できる作業を選ぶ | [別プロジェクトでの本人の待機](./17-phase-2/tickets/AWOP-17-09-C8.md)を考慮し、専用DB上で3経路の一覧と受領結果を比較 | [サーバーでの照会と受領](./17-phase-2/tickets/AWOP-17-09-C4.md)と[実機での同時受領](./17-phase-2/tickets/AWOP-17-09-C7.md) |
| 差し戻し後の修正回数を追う | [検証と評価の履歴](./17-phase-2/tickets/AWOP-17-10-C7.md)をRustとTypeScriptで照合 | [保存と再指示](./17-phase-2/tickets/AWOP-17-10-C3.md)と[別ブラウザからの指示](./17-phase-2/tickets/AWOP-17-10-C6.md) |
| バックアップの整理を再開する | [未確定の削除](./17-phase-2/tickets/AWOP-17-20-C10.md)を模擬保存先の記録と照合し、復旧後の保存でも直近5世代を保持 | 署名サービスの監査記録と応答を含む運用確認 |

### R2-W02の確認結果と引き継ぎ

[7件のPRの取り込み](./summaries/2026-12/15/20261215T060623Z-R2-W02-merge-coordinator-attempt-01.md)は完了しました。[配布用Runnerの分離](./summaries/2026-12/15/20261215T084858Z-R2-W02-staging-deployment-coordinator-attempt-02.md)の後にサービス設定を移行し、[サーバーとWebのStaging配布](./summaries/2026-12/15/20261215T100838Z-R2-W02-staging-deployment-coordinator-attempt-03.md)を完了しました。サーバーは `dfe9cd512cc3`、Webは `368fa29b9ea3` で稼働し、DB移行4件を適用しました。両サービスともホスト内の直接接続とHTTPS経由でHTTP 200を確認しました。GitHubログイン用の既存設定を維持し、専用の暗号鍵が必要なリポジトリ連携は無効のままです。

[配布成功後の旧版整理](./summaries/2026-12/15/20261215T073554Z-R2-W03-staging-retention-coordinator-attempt-01.md)は隔離試験を終え、[awop-ops の main に取り込みました](./summaries/2026-12/15/20261215T075011Z-R2-W03-staging-retention-merge-coordinator-attempt-01.md)。両サービスの直前の成功版には検証一覧がないため、[以前に調べた旧版](./summaries/2026-12/15/20261215T071837Z-R2-W02-staging-inventory-coordinator-attempt-01.md)を含めて削除を見送りました。

マップと改善提案の結合試験には各PRの候補版を使いました。[移行前の確定版からの部分更新](./summaries/tickets/17-phase-2/AWOP-17-16-C6/20261215T054217Z-coordinator-attempt-02.md)も専用DBで確認しました。関係を確認できない場合は現行版を保ち、全体の再解析結果の確定後に増分を反映できます。マージ後は[確定版の依存を使った結合試験](./summaries/2026-12/15/20261215T065836Z-R2-W03-dependencies-coordinator-attempt-01.md)で、改名前の版、増分版、変更なしの版を照合しました。

| 利用者の操作 | 今回確かめた範囲 | 次に実際の操作で確認する区間 |
| --- | --- | --- |
| GitHubと連携し、ログアウトする | 模擬認証で本人の照合と再認可を確認。[Chromeの2タブからサーバーと専用DBまで](./summaries/tickets/17-phase-2/AWOP-17-02-C5/20261215T040106Z-coordinator-attempt-01.md)を通し、ログアウトしたセッションの連携情報だけが消え、両タブで再取得が止まることを確認 | [登録と初回解析](./17-phase-2/tickets/AWOP-17-02-C4.md)で、本人とAppの権限が両方有効なときだけ登録と解析予約が残ること |
| Markdownから依頼を作る | 両CLIから模擬サーバーまで選択、訂正、再開を確認。選択だけでは作業を始めず、ファイルの保存場所も送らない | [R2-W05の結合確認](./summaries/tickets/17-phase-2/AWOP-17-04-C7/20261217T163042Z-coordinator-attempt-01.md)まで進行。両CLIとWebから同じサーバーまで通して照合 |
| 調査と実装を依頼する | 専用DBで両方の初期割当が残り、調査待ちの実装が実行対象に入らないことを確認 | [調査結果の反映](./17-phase-2/tickets/AWOP-17-05-C4.md)後、[受領の再判定](./17-phase-2/tickets/AWOP-17-09-C3.md)で正しい対象だけを予約できること |
| 構成マップの履歴からファイルを開く | 専用DB、履歴API、Webを通し、5版のリンクを照合。別の試験で関数とモジュールを含む初回確定、改名、再更新、変更なしの4版を保存し、各版の読み込み・呼び出しと出典を確認。関係不明と確認済み0件を区別。改名前の版では当時のパスを使い、根拠がない版と削除後にはリンクを表示しない | [再解析を再開](./17-phase-2/tickets/AWOP-17-15-C3.md)し、[増分反映](./17-phase-2/tickets/AWOP-17-16-C4.md)と競合しても履歴に重複や取り違えがないこと |
| Linux版を導入・更新する | 試験用署名でARM64の個人導入、コンテナ2種への組み込み、手動更新を確認。全経路で改変を拒否。AMD64はビルドと形式の確認まで | [Mac版未導入機](./17-phase-2/tickets/AWOP-17-08-C9.md)と[登録・再接続](./17-phase-2/tickets/AWOP-17-08-C7.md)は実機検証に残す |
| 改善提案を採用する | 専用DBに保存した2提案の承認済みテストを隔離したRunnerで実行。元の確認項目と承認版に成功・失敗を照合し、別の提案や旧版の結果を拒否 | [実際の採用操作](./17-phase-2/tickets/AWOP-17-18-C7.md)から依頼が1回だけ作られ、[通常の受領後](./17-phase-2/tickets/AWOP-17-08-C10.md)に許可したテストだけが起動し、実際の結果が履歴に残ること |
| 保存したデータを復元する | 専用DBと模擬ストレージでダンプと添付の暗号化・復号、破損や未確定削除の拒否を確認 | [最新の削除台帳を使う復元](./17-phase-2/tickets/AWOP-17-20-C5.md)と[実際のS3からの隔離復元](./17-phase-2/tickets/AWOP-17-25-C5.md)で削除済みデータが戻らないこと |

### R2-W00とR2-W01の確認結果と引き継ぎ

| 利用者の操作 | 今回確かめた範囲 | 次に実際の操作で確認する区間 |
| --- | --- | --- |
| Web・RunnerでTaskを受領した直後に通信が切れる | [専用DBとHTTP処理](./17-phase-2/tickets/AWOP-17-01.md)の応答をWebとRunnerに渡し、元の実行だけを表示・復元。解除後の再割り当てと権限失効も確認 | [通常起動したMac](./17-phase-2/tickets/AWOP-17-23-C4.md)と[ARM64コンテナ](./17-phase-2/tickets/AWOP-17-08-C7.md)で、実際の受領からWebへの結果返送までを追跡 |
| CLIから実装を引き受ける | [利用許可と受領の試験](./summaries/2026-12/18/20261218T060942Z-R2-W06-integration-coordinator-attempt-01.md)で本人による許可、提出先の権限、応答消失後の再照会、実行が1件であること、取消し後の拒否を両CLIで確認 | 実機での通信と、提出先を変更した場合の再検証、統合完了の判定を確認 |
| 担当変更・解除の応答が届かない | [専用DB・HTTP応答と担当者欄の描画試験](./summaries/tickets/17-phase-2/AWOP-17-01/20261214T162015Z-coordinator-attempt-02.md)で、保存済み・未保存・失効を照合。先に照会が確定した後の遅延要求を拒否し、再読み込みでも変更は1回。[再ログイン時](./summaries/tickets/17-phase-2/AWOP-17-01/20261214T172601Z-coordinator-attempt-03.md)は旧認証の失効と遅延変更の拒否を確認して現在の担当者を表示 | [実ブラウザと稼働サーバーでの通し試験](./17-phase-2/tickets/AWOP-17-01-C6.md)で同一タブでの再ログインから次の手動操作まで確認 |
| 非公開リポジトリを追加 | 本人とAppの権限、旧登録との重複判定、再認可とログイン失効の契約 | [連携と初期解析](./17-phase-2/tickets/AWOP-17-02-C4.md)。保留時は登録も解析予約も残さないこと |
| 候補から依頼を作成 | [別の相談の開始と保持期限](./summaries/tickets/17-phase-2/AWOP-17-04-C7/20261217T163042Z-coordinator-attempt-01.md)を専用DBで確認。[再接続と別の相談の承認](./summaries/2026-12/18/20261218T013744Z-R2-W05-review-coordinator-attempt-01.md)を確認。古い版は拒否 | [承認後の計画作成](./17-phase-2/tickets/AWOP-17-04.md)と両CLIからの操作を照合 |
| Runnerを登録・置き換え | 現行Webの発行要求からサーバー、専用DB、状態再取得、登録解除まで確認。新しい名前付き要求は現行サーバーが拒否。所有者判定と連携失効は別途検証 | [Webから指定した旧IDだけがMacでの登録成功時に失効することをDBと照合](./17-phase-2/tickets/AWOP-17-06-C6.md) |
| Mac版を導入・更新 | 通知からの手動操作、起動前の照合、受領と更新の競合を合成データで確認 | [署名・公証済みDMGでのFinder起動](./17-phase-2/tickets/AWOP-17-07-C4.md)と[手動更新と登録引き継ぎ](./17-phase-2/tickets/AWOP-17-07-C5.md)を同じ版で確認 |
| コンテナ版を使う | GNU版の両CPUのビルド、ARM64のTLSと登録保護。[別コンテナでAIとテストの許可先・書き込み範囲を分離](./17-phase-2/tickets/AWOP-17-08-C3.md)し、通常起動から模擬先への固定HTTPS GETと拒否を確認。[登録・許可・状態照会](./17-phase-2/tickets/AWOP-17-08-C4.md)は隔離した2台と模擬HTTPSで、[本人メニュー・設定と日本語ヘルプ](./17-phase-2/tickets/AWOP-17-08-C6.md)は模擬APIで検証 | [通常Taskの実行制限](./17-phase-2/tickets/AWOP-17-08-C10.md)と[両CLIの通常手順](./17-phase-2/tickets/AWOP-17-13-C3.md)を実装し、[Mac版未導入機での起動とTLS](./17-phase-2/tickets/AWOP-17-08-C9.md)と[2人での受領・再接続・結果返送](./17-phase-2/tickets/AWOP-17-08-C7.md)を確認 |
| AIに調査・実装を依頼 | [模擬CLIの試験](./17-phase-2/tickets/AWOP-17-13-C4.md)で6分野の選択・併用、同率時の優先順、該当なし、実行回数と理由の記録を確認 | [両CLIの実機照合](./17-phase-2/tickets/AWOP-17-13-C6.md)で選択、実行、運営用記録を突合 |
| 一括再解析を依頼して履歴を開く | [専用DBの応答とWebの読み取り処理](./summaries/tickets/17-phase-2/AWOP-17-15-C3/20261217T155254Z-coordinator-attempt-01.md)で応答消失後の元の予約、下書き・履歴・確定版を照合 | [どちらの順でも確定できること](./summaries/tickets/17-phase-2/AWOP-17-15-C11/20261217T163042Z-coordinator-attempt-01.md)を確認済み。履歴を閲覧中の画面で選択位置を照合 |
| 改善を報告・採用 | 重複報告の保存と集約の設計、Web 8操作・Runner 4操作の公開契約 | [集約](./17-phase-2/tickets/AWOP-17-18-C6.md)後の[画面](./17-phase-2/tickets/AWOP-17-18-C8.md)と[採用結果](./17-phase-2/tickets/AWOP-17-18-C7.md)を照合し、依頼が一度だけ作られること。[2台のRunnerから同時に報告](./17-phase-2/tickets/AWOP-17-18-C10.md)しても出典が失われないこと |
| バックアップ失敗を確認 | 従来の通知画面と権限の再確認を合成応答で検証 | [障害発生](./17-phase-2/tickets/AWOP-17-20-C3.md)から[通知表示](./17-phase-2/tickets/AWOP-17-20-C9.md)まで。開発チーム全員と非参加者の違い、退会後の非表示 |
| 検証済みの版を導入 | 検証・導入前後の照合と誤った書き込みの拒否を隔離環境で確認 | [配布物の保護](./17-phase-2/tickets/AWOP-17-22-C2.md)から[運用確認](./17-phase-2/tickets/AWOP-17-25-C6.md)まで。版や環境が異なれば停止すること |

## 実機検証

端末、承認済みの配布物、実際のブラウザや登録済みRunnerが必要な確認を15件（23人日）に分けました。各チケットの担当は `ai-worker-operations-platform` です。先行成果と検証環境がそろったものから実施し、対象版、操作、実測結果を[検証記録](./17-phase-2/README.md#検証記録)に残します。通常作業の件数には含めません。

実装時には自動試験と隔離環境で可能な結合試験を行います。実機検証を待つ間も、実装だけに依存する作業は進められます。実機検証が必要な親チケットは、対象版の合格記録を確認してから受け入れます。[公開前に必須の試験と提供目標](#統合と公開の判定)の区別も維持します。

| 実行単位 | 必要な環境 | 人日 | 先行チケット | 状態 |
| --- | --- | ---: | --- | --- |
| [AWOP-17-07-C4 署名・公証済みDMGの事前検証とFinder起動](./17-phase-2/tickets/AWOP-17-07-C4.md) | 承認済みの署名・公証済みDMG、独立した照合情報、隔離したApple Silicon Mac（macOS 26.x） | 1 | [AWOP-17-07-C1](./17-phase-2/tickets/AWOP-17-07-C1.md) | `BLOCKED` |
| [AWOP-17-01-C6 実ブラウザで担当変更の応答消失と再ログインを確認する](./17-phase-2/tickets/AWOP-17-01-C6.md) | 実ブラウザ、検証用Web・サーバーと専用DB | 1 | [AWOP-17-01-C2](./17-phase-2/tickets/AWOP-17-01-C2.md)、[AWOP-17-01-C3](./17-phase-2/tickets/AWOP-17-01-C3.md)、[AWOP-17-01-C5](./17-phase-2/tickets/AWOP-17-01-C5.md) | `BACKLOG` |
| [AWOP-17-08-C9 Mac版アプリ未導入環境でのLinux CLI起動とTLS](./17-phase-2/tickets/AWOP-17-08-C9.md) | Mac版アプリ未導入のApple Silicon Mac、ARM64コンテナと試験用TLS | 1 | [AWOP-17-08-C8](./17-phase-2/tickets/AWOP-17-08-C8.md) | `BLOCKED` |
| [AWOP-17-22-C4 ログイン復帰とセッション失効の実環境確認](./17-phase-2/tickets/AWOP-17-22-C4.md) | 許可済みのStaging接続元、検証用GitHubアカウントと同一ブラウザの2タブ | 2 | [AWOP-17-22-C3](./17-phase-2/tickets/AWOP-17-22-C3.md)、[AWOP-17-02-C5](./17-phase-2/tickets/AWOP-17-02-C5.md)、[AWOP-17-02-C4](./17-phase-2/tickets/AWOP-17-02-C4.md) | `BACKLOG` |
| [AWOP-17-06-C6 Mac版の登録・改名・置き換えを実機で確認する](./17-phase-2/tickets/AWOP-17-06-C6.md) | 検証用Mac、2人分の登録と専用DB | 2 | [AWOP-17-06-C3](./17-phase-2/tickets/AWOP-17-06-C3.md)、[AWOP-17-06-C4](./17-phase-2/tickets/AWOP-17-06-C4.md)、[AWOP-17-06-C5](./17-phase-2/tickets/AWOP-17-06-C5.md) | `BACKLOG` |
| [AWOP-17-03-C6 別端末で削除保留の表示と管理者の再試行を確認する](./17-phase-2/tickets/AWOP-17-03-C6.md) | 2端末、検証用Projectと隔離した台帳 | 1 | [AWOP-17-03-C3](./17-phase-2/tickets/AWOP-17-03-C3.md)、[AWOP-17-03-C4](./17-phase-2/tickets/AWOP-17-03-C4.md) | `BACKLOG` |
| [AWOP-17-07-C5 Mac版の導入案内から手動更新・登録引き継ぎまでの実機検証](./17-phase-2/tickets/AWOP-17-07-C5.md) | 旧版と候補版、実機の登録、公式ページの案内 | 1 | [AWOP-17-07-C2](./17-phase-2/tickets/AWOP-17-07-C2.md)、[AWOP-17-07-C3](./17-phase-2/tickets/AWOP-17-07-C3.md)、[AWOP-17-07-C4](./17-phase-2/tickets/AWOP-17-07-C4.md) | `BACKLOG` |
| [AWOP-17-09-C7 Webと両CLIから2人・2台で同時受領を確認する](./17-phase-2/tickets/AWOP-17-09-C7.md) | 2人、登録済みRunner 2台、Webと両CLI | 1 | [AWOP-17-09-C4](./17-phase-2/tickets/AWOP-17-09-C4.md)、[AWOP-17-09-C5](./17-phase-2/tickets/AWOP-17-09-C5.md)、[AWOP-17-09-C6](./17-phase-2/tickets/AWOP-17-09-C6.md)、[AWOP-17-13-C3](./17-phase-2/tickets/AWOP-17-13-C3.md) | `BACKLOG` |
| [AWOP-17-10-C6 受領時と別のブラウザから修正を指示する](./17-phase-2/tickets/AWOP-17-10-C6.md) | 試験用Runner、受領時と別のブラウザ | 1 | [AWOP-17-10-C3](./17-phase-2/tickets/AWOP-17-10-C3.md)、[AWOP-17-10-C4](./17-phase-2/tickets/AWOP-17-10-C4.md)、[AWOP-17-10-C5](./17-phase-2/tickets/AWOP-17-10-C5.md)、[AWOP-17-10-C9](./17-phase-2/tickets/AWOP-17-10-C9.md) | `BACKLOG` |
| [AWOP-17-18-C10 2台のRunnerからの同時報告と管理者画面の集約を確認する](./17-phase-2/tickets/AWOP-17-18-C10.md) | 登録済みRunner 2台、管理者画面と試験データ | 1 | [AWOP-17-18-C4](./17-phase-2/tickets/AWOP-17-18-C4.md)、[AWOP-17-18-C5](./17-phase-2/tickets/AWOP-17-18-C5.md)、[AWOP-17-18-C6](./17-phase-2/tickets/AWOP-17-18-C6.md)、[AWOP-17-18-C8](./17-phase-2/tickets/AWOP-17-18-C8.md) | `BACKLOG` |
| [AWOP-17-13-C6 両CLI・3工程・7手順の実機照合](./17-phase-2/tickets/AWOP-17-13-C6.md) | 検証用Mac、利用承認を受けた両CLIとモデル | 3 | [AWOP-17-13-C4](./17-phase-2/tickets/AWOP-17-13-C4.md)、[AWOP-17-13-C5](./17-phase-2/tickets/AWOP-17-13-C5.md)、[AWOP-17-09-C4](./17-phase-2/tickets/AWOP-17-09-C4.md) | `BACKLOG` |
| [AWOP-17-12-C4 PCとスマートフォンの通知と既読同期を実機で確認する](./17-phase-2/tickets/AWOP-17-12-C4.md) | 同じ担当者が使うPCとスマートフォン | 1 | [AWOP-17-12-C2](./17-phase-2/tickets/AWOP-17-12-C2.md)、[AWOP-17-12-C3](./17-phase-2/tickets/AWOP-17-12-C3.md) | `BACKLOG` |
| [AWOP-17-08-C7 ARM64コンテナでの接続受け入れ](./17-phase-2/tickets/AWOP-17-08-C7.md) | Mac版アプリ未導入のApple Silicon Mac、ARM64コンテナ、検証用アカウント2人分 | 3 | [依存欄の11件](./17-phase-2/tickets/AWOP-17-08-C7.md) | `BACKLOG` |
| [AWOP-17-23-C4 通常起動したMacで一般Taskの切断と復旧を確認する](./17-phase-2/tickets/AWOP-17-23-C4.md) | Linux版未導入のMac、検証用の一般Taskと隔離した作業ツリー | 1 | [AWOP-17-23-C1](./17-phase-2/tickets/AWOP-17-23-C1.md)、[AWOP-17-23-C2](./17-phase-2/tickets/AWOP-17-23-C2.md)、[AWOP-17-23-C3](./17-phase-2/tickets/AWOP-17-23-C3.md) | `BACKLOG` |
| [AWOP-17-25-C4 Stagingで通常起動したMacの一般Taskを復旧する](./17-phase-2/tickets/AWOP-17-25-C4.md) | 検証用Mac、承認済みのStaging環境と公開候補版 | 3 | [AWOP-17-25-C1](./17-phase-2/tickets/AWOP-17-25-C1.md) | `BACKLOG` |

## 実行単位の一覧

通常作業246件（788人日）の着手順です。先行チケットが[実機検証](#実機検証)にある場合は、その結果も確認します。

### R2-W00

| 実行単位 | 担当 | 人日 | 先行チケット | 状態 |
| --- | --- | ---: | --- | --- |
| [AWOP-17-01-C1 保存結果を表す共通エラー契約](./17-phase-2/tickets/AWOP-17-01-C1.md) | awop-protocol | 2 | なし | `DONE` |
| [AWOP-17-02-C2 所有者と連携権限の判定](./17-phase-2/tickets/AWOP-17-02-C2.md) | awop-project-access | 3 | なし | `DONE` |
| [AWOP-17-04-C1 候補と下書きの受け渡し](./17-phase-2/tickets/AWOP-17-04-C1.md) | awop-protocol | 2 | なし | `DONE` |
| [AWOP-17-06-C1 Runner名と置き換え対象の契約](./17-phase-2/tickets/AWOP-17-06-C1.md) | awop-protocol | 2 | なし | `DONE` |
| [AWOP-17-06-C2 所有者ごとの名前と連携の扱い](./17-phase-2/tickets/AWOP-17-06-C2.md) | awop-project-access | 3 | なし | `DONE` |
| [AWOP-17-07-C1 Mac配布物の事前検証](./17-phase-2/tickets/AWOP-17-07-C1.md) | awop-runner | 3 | なし | `DONE` |
| [AWOP-17-08-C1 コンテナ版の実行境界と検証方法の決定](./17-phase-2/tickets/AWOP-17-08-C1.md) | ai-worker-operations-platform | 3 | なし | `DONE` |
| [AWOP-17-13-C1 6分野の適用条件と選択理由の記録](./17-phase-2/tickets/AWOP-17-13-C1.md) | ai-worker-operations-platform | 2 | なし | `DONE` |
| [AWOP-17-15-C1 進捗・バッチ・版別グラフの入出力](./17-phase-2/tickets/AWOP-17-15-C1.md) | awop-protocol | 3 | なし | `DONE` |
| [AWOP-17-18-C1 改善提案と採用の物理設計](./17-phase-2/tickets/AWOP-17-18-C1.md) | ai-worker-operations-platform | 3 | なし | `DONE` |
| [AWOP-17-20-C1 バックアップ失敗通知の閲覧契約](./17-phase-2/tickets/AWOP-17-20-C1.md) | awop-protocol | 2 | なし | `DONE` |
| [AWOP-17-22-C1 配布担当の境界と検証記録の確定](./17-phase-2/tickets/AWOP-17-22-C1.md) | ai-worker-operations-platform | 2 | なし | `DONE` |

### R2-W01

| 実行単位 | 担当 | 人日 | 先行チケット | 状態 |
| --- | --- | ---: | --- | --- |
| [AWOP-17-01-C2 トランザクションの結果判定と照会](./17-phase-2/tickets/AWOP-17-01-C2.md) | awop-control-plane | 4 | [AWOP-17-01-C1](./17-phase-2/tickets/AWOP-17-01-C1.md) | `DONE` |
| [AWOP-17-01-C3 保存結果に応じた案内と再送の抑止](./17-phase-2/tickets/AWOP-17-01-C3.md) | awop-web | 1 | [AWOP-17-01-C1](./17-phase-2/tickets/AWOP-17-01-C1.md) | `DONE` |
| [AWOP-17-01-C4 通信復旧後の保存結果の照合](./17-phase-2/tickets/AWOP-17-01-C4.md) | awop-runner | 3 | [AWOP-17-01-C1](./17-phase-2/tickets/AWOP-17-01-C1.md) | `DONE` |
| [AWOP-17-01-C5 担当変更の操作IDと照会結果の契約](./17-phase-2/tickets/AWOP-17-01-C5.md) | awop-protocol | 1 | [AWOP-17-01-C1](./17-phase-2/tickets/AWOP-17-01-C1.md) | `DONE` |
| [AWOP-17-02-C1 ログインと連携の再認可契約](./17-phase-2/tickets/AWOP-17-02-C1.md) | awop-protocol | 2 | [AWOP-17-01-C1](./17-phase-2/tickets/AWOP-17-01-C1.md) | `DONE` |
| [AWOP-17-03-C2 削除保留中の参加者と管理者の権限](./17-phase-2/tickets/AWOP-17-03-C2.md) | awop-project-access | 3 | [AWOP-17-02-C2](./17-phase-2/tickets/AWOP-17-02-C2.md) | `DONE` |
| [AWOP-17-04-C2 候補の保存範囲と期限](./17-phase-2/tickets/AWOP-17-04-C2.md) | awop-workflow | 4 | [AWOP-17-04-C1](./17-phase-2/tickets/AWOP-17-04-C1.md) | `DONE` |
| [AWOP-17-05-C1 計画の根拠と調査依存の契約](./17-phase-2/tickets/AWOP-17-05-C1.md) | awop-protocol | 3 | [AWOP-17-04-C1](./17-phase-2/tickets/AWOP-17-04-C1.md)、[AWOP-17-06-C1](./17-phase-2/tickets/AWOP-17-06-C1.md) | `DONE` |
| [AWOP-17-07-C2 更新ボタンと登録状態の引継ぎ](./17-phase-2/tickets/AWOP-17-07-C2.md) | awop-runner | 3 | [AWOP-17-07-C1](./17-phase-2/tickets/AWOP-17-07-C1.md) | `DONE` |
| [AWOP-17-08-C3 登録情報の保護と工程別の隔離基盤](./17-phase-2/tickets/AWOP-17-08-C3.md) | awop-runner | 5 | [AWOP-17-08-C1](./17-phase-2/tickets/AWOP-17-08-C1.md)、[AWOP-17-06-C1](./17-phase-2/tickets/AWOP-17-06-C1.md) | `DONE` |
| [AWOP-17-08-C8 Linux CLIの起動・信頼ストアとビルド環境](./17-phase-2/tickets/AWOP-17-08-C8.md) | awop-runner | 4 | [AWOP-17-08-C1](./17-phase-2/tickets/AWOP-17-08-C1.md) | `DONE` |
| [AWOP-17-15-C2 解析予約・下書き・履歴の分離](./17-phase-2/tickets/AWOP-17-15-C2.md) | awop-repository-map | 4 | [AWOP-17-15-C1](./17-phase-2/tickets/AWOP-17-15-C1.md) | `DONE` |
| [AWOP-17-15-C5 進捗不明と対象ごとの下書き確定](./17-phase-2/tickets/AWOP-17-15-C5.md) | awop-web | 4 | [AWOP-17-15-C1](./17-phase-2/tickets/AWOP-17-15-C1.md) | `DONE` |
| [AWOP-17-18-C2 改善解析と提案の操作契約](./17-phase-2/tickets/AWOP-17-18-C2.md) | awop-protocol | 3 | [AWOP-17-18-C1](./17-phase-2/tickets/AWOP-17-18-C1.md) | `DONE` |
| [AWOP-17-19-C1 報告と問い合わせの保存設計](./17-phase-2/tickets/AWOP-17-19-C1.md) | ai-worker-operations-platform | 3 | [AWOP-17-18-C1](./17-phase-2/tickets/AWOP-17-18-C1.md) | `DONE` |
| [AWOP-17-20-C4 本番運用者だけのバックアップ通知](./17-phase-2/tickets/AWOP-17-20-C4.md) | awop-web | 2 | [AWOP-17-20-C1](./17-phase-2/tickets/AWOP-17-20-C1.md) | `DONE` |
| [AWOP-17-22-C2 検証済みの配布一式を導入完了まで保護する](./17-phase-2/tickets/AWOP-17-22-C2.md) | awop-ops | 4 | [AWOP-17-22-C1](./17-phase-2/tickets/AWOP-17-22-C1.md) | `DONE` |

### R2-W02

| 実行単位 | 担当 | 人日 | 先行チケット | 状態 |
| --- | --- | ---: | --- | --- |
| [AWOP-17-02-C3 セッション別の暗号化保存と失効](./17-phase-2/tickets/AWOP-17-02-C3.md) | awop-control-plane | 5 | [AWOP-17-02-C1](./17-phase-2/tickets/AWOP-17-02-C1.md) | `DONE` |
| [AWOP-17-02-C7 プロジェクト作成時のリポジトリ指定契約](./17-phase-2/tickets/AWOP-17-02-C7.md) | awop-protocol | 2 | [AWOP-17-02-C1](./17-phase-2/tickets/AWOP-17-02-C1.md) | `DONE` |
| [AWOP-17-02-C5 再認可・連携の案内とログアウト](./17-phase-2/tickets/AWOP-17-02-C5.md) | awop-web | 3 | [AWOP-17-02-C1](./17-phase-2/tickets/AWOP-17-02-C1.md)、[AWOP-17-01-C3](./17-phase-2/tickets/AWOP-17-01-C3.md) | `DONE` |
| [AWOP-17-03-C1 保留の理由・制限・削除結果の契約](./17-phase-2/tickets/AWOP-17-03-C1.md) | awop-protocol | 2 | [AWOP-17-02-C1](./17-phase-2/tickets/AWOP-17-02-C1.md) | `DONE` |
| [AWOP-17-04-C4 Supervisorによる要望分割と対話](./17-phase-2/tickets/AWOP-17-04-C4.md) | awop-runner | 4 | [AWOP-17-04-C1](./17-phase-2/tickets/AWOP-17-04-C1.md)、[AWOP-17-01-C4](./17-phase-2/tickets/AWOP-17-01-C4.md) | `DONE` |
| [AWOP-17-05-C3 実装と調査の作成・差し替え規則](./17-phase-2/tickets/AWOP-17-05-C3.md) | awop-workflow | 5 | [AWOP-17-05-C1](./17-phase-2/tickets/AWOP-17-05-C1.md)、[AWOP-17-04-C2](./17-phase-2/tickets/AWOP-17-04-C2.md) | `DONE` |
| [AWOP-17-06-C5 登録と改名をMac版の接続に反映する](./17-phase-2/tickets/AWOP-17-06-C5.md) | awop-runner | 2 | [AWOP-17-06-C1](./17-phase-2/tickets/AWOP-17-06-C1.md)、[AWOP-17-01-C4](./17-phase-2/tickets/AWOP-17-01-C4.md) | `DONE` |
| [AWOP-17-08-C2 Linux CLIの配布物作成と導入前検証](./17-phase-2/tickets/AWOP-17-08-C2.md) | awop-runner | 5 | [AWOP-17-08-C8](./17-phase-2/tickets/AWOP-17-08-C8.md) | `DONE` |
| [AWOP-17-09-C1 受領専用APIと候補・優先度の契約](./17-phase-2/tickets/AWOP-17-09-C1.md) | awop-protocol | 3 | [AWOP-17-05-C1](./17-phase-2/tickets/AWOP-17-05-C1.md)、[AWOP-17-06-C1](./17-phase-2/tickets/AWOP-17-06-C1.md) | `DONE` |
| [AWOP-17-15-C4 初回解析の切断処理と除外対象](./17-phase-2/tickets/AWOP-17-15-C4.md) | awop-runner | 4 | [AWOP-17-15-C1](./17-phase-2/tickets/AWOP-17-15-C1.md)、[AWOP-17-08-C3](./17-phase-2/tickets/AWOP-17-08-C3.md) | `DONE` |
| [AWOP-17-15-C6 履歴から開くファイルとコードグラフ](./17-phase-2/tickets/AWOP-17-15-C6.md) | awop-web | 4 | [AWOP-17-15-C5](./17-phase-2/tickets/AWOP-17-15-C5.md) | `DONE` |
| [AWOP-17-15-C7 版別のパス保存と構成マップの履歴API](./17-phase-2/tickets/AWOP-17-15-C7.md) | awop-control-plane | 4 | [AWOP-17-15-C2](./17-phase-2/tickets/AWOP-17-15-C2.md) | `DONE` |
| [AWOP-17-15-C8 マップ履歴で関係が不明な版を区別する契約](./17-phase-2/tickets/AWOP-17-15-C8.md) | awop-protocol | 1 | [AWOP-17-15-C2](./17-phase-2/tickets/AWOP-17-15-C2.md) | `DONE` |
| [AWOP-17-15-C9 版別の関係を保存するDB移行と履歴APIの読出し](./17-phase-2/tickets/AWOP-17-15-C9.md) | awop-control-plane | 3 | [AWOP-17-15-C2](./17-phase-2/tickets/AWOP-17-15-C2.md) | `DONE` |
| [AWOP-17-15-C10 履歴で選んだ版の関係と確認できない状態の表示](./17-phase-2/tickets/AWOP-17-15-C10.md) | awop-web | 2 | [AWOP-17-15-C5](./17-phase-2/tickets/AWOP-17-15-C5.md) | `DONE` |
| [AWOP-17-16-C2 根拠が一致する増分だけを公開する](./17-phase-2/tickets/AWOP-17-16-C2.md) | awop-repository-map | 4 | [AWOP-17-15-C2](./17-phase-2/tickets/AWOP-17-15-C2.md) | `DONE` |
| [AWOP-17-16-C5 関数を含む確定マップの増分更新と版別保存](./17-phase-2/tickets/AWOP-17-16-C5.md) | awop-repository-map | 4 | [AWOP-17-15-C2](./17-phase-2/tickets/AWOP-17-15-C2.md) | `DONE` |
| [AWOP-17-16-C6 移行前に確定したマップの部分更新で既存の関係を保護する](./17-phase-2/tickets/AWOP-17-16-C6.md) | awop-repository-map | 1 | [AWOP-17-15-C2](./17-phase-2/tickets/AWOP-17-15-C2.md) | `DONE` |
| [AWOP-17-18-C9 顧客の改善提案から承認契約へ検証方法を引き継ぐ](./17-phase-2/tickets/AWOP-17-18-C9.md) | awop-workflow | 4 | [AWOP-17-18-C2](./17-phase-2/tickets/AWOP-17-18-C2.md) | `DONE` |
| [AWOP-17-18-C11 改善の確認項目と承認する既存テストの対応付け](./17-phase-2/tickets/AWOP-17-18-C11.md) | awop-workflow | 2 | [AWOP-17-18-C2](./17-phase-2/tickets/AWOP-17-18-C2.md) | `DONE` |
| [AWOP-17-18-C12 改善に対応付けた承認済みテストの実行と結果返却](./17-phase-2/tickets/AWOP-17-18-C12.md) | awop-runner | 3 | [AWOP-17-18-C2](./17-phase-2/tickets/AWOP-17-18-C2.md) | `DONE` |
| [AWOP-17-19-C2 報告・受付・本体改善の契約](./17-phase-2/tickets/AWOP-17-19-C2.md) | awop-protocol | 3 | [AWOP-17-19-C1](./17-phase-2/tickets/AWOP-17-19-C1.md)、[AWOP-17-18-C2](./17-phase-2/tickets/AWOP-17-18-C2.md) | `DONE` |
| [AWOP-17-20-C2 暗号化した保存世代と削除台帳の読み書き](./17-phase-2/tickets/AWOP-17-20-C2.md) | awop-control-plane | 5 | [AWOP-17-01-C2](./17-phase-2/tickets/AWOP-17-01-C2.md) | `DONE` |

### R2-W03

| 実行単位 | 担当 | 人日 | 先行チケット | 状態 |
| --- | --- | ---: | --- | --- |
| [AWOP-17-02-C4 連携許可と初期解析の予約](./17-phase-2/tickets/AWOP-17-02-C4.md) | awop-control-plane | 4 | [AWOP-17-02-C2](./17-phase-2/tickets/AWOP-17-02-C2.md)、[AWOP-17-02-C3](./17-phase-2/tickets/AWOP-17-02-C3.md)、[AWOP-17-02-C7](./17-phase-2/tickets/AWOP-17-02-C7.md) | `DONE` |
| [AWOP-17-02-C6 招待受諾とAppログインの接続](./17-phase-2/tickets/AWOP-17-02-C6.md) | awop-control-plane | 3 | [AWOP-17-02-C3](./17-phase-2/tickets/AWOP-17-02-C3.md)、[AWOP-17-02-C2](./17-phase-2/tickets/AWOP-17-02-C2.md) | `DONE` |
| [AWOP-17-02-C8 プロジェクト作成画面でのリポジトリ指定](./17-phase-2/tickets/AWOP-17-02-C8.md) | awop-web | 3 | [AWOP-17-02-C5](./17-phase-2/tickets/AWOP-17-02-C5.md)、[AWOP-17-02-C7](./17-phase-2/tickets/AWOP-17-02-C7.md) | `DONE` |
| [AWOP-17-03-C4 削除保留の表示と再試行](./17-phase-2/tickets/AWOP-17-03-C4.md) | awop-web | 2 | [AWOP-17-03-C1](./17-phase-2/tickets/AWOP-17-03-C1.md)、[AWOP-17-02-C5](./17-phase-2/tickets/AWOP-17-02-C5.md) | `DONE` |
| [AWOP-17-04-C5 依頼のプレビューと下書き再開](./17-phase-2/tickets/AWOP-17-04-C5.md) | awop-web | 3 | [AWOP-17-04-C1](./17-phase-2/tickets/AWOP-17-04-C1.md)、[AWOP-17-02-C5](./17-phase-2/tickets/AWOP-17-02-C5.md) | `DONE` |
| [AWOP-17-05-C2 調査の要否と実装内容の更新案](./17-phase-2/tickets/AWOP-17-05-C2.md) | awop-runner | 5 | [AWOP-17-05-C1](./17-phase-2/tickets/AWOP-17-05-C1.md)、[AWOP-17-04-C4](./17-phase-2/tickets/AWOP-17-04-C4.md) | `DONE` |
| [AWOP-17-06-C3 登録と失効の一括確定](./17-phase-2/tickets/AWOP-17-06-C3.md) | awop-control-plane | 5 | [AWOP-17-06-C1](./17-phase-2/tickets/AWOP-17-06-C1.md)、[AWOP-17-06-C2](./17-phase-2/tickets/AWOP-17-06-C2.md)、[AWOP-17-02-C3](./17-phase-2/tickets/AWOP-17-02-C3.md)、[AWOP-17-01-C2](./17-phase-2/tickets/AWOP-17-01-C2.md) | `DONE` |
| [AWOP-17-06-C4 Runner設定と置き換えの導線](./17-phase-2/tickets/AWOP-17-06-C4.md) | awop-web | 2 | [AWOP-17-06-C1](./17-phase-2/tickets/AWOP-17-06-C1.md)、[AWOP-17-02-C5](./17-phase-2/tickets/AWOP-17-02-C5.md) | `DONE` |
| [AWOP-17-09-C2 着手可能性・優先度・順序](./17-phase-2/tickets/AWOP-17-09-C2.md) | awop-workflow | 4 | [AWOP-17-09-C1](./17-phase-2/tickets/AWOP-17-09-C1.md)、[AWOP-17-05-C3](./17-phase-2/tickets/AWOP-17-05-C3.md) | `DONE` |
| [AWOP-17-09-C8 別プロジェクトでの本人の待機を受領前にも確認する](./17-phase-2/tickets/AWOP-17-09-C8.md) | awop-workflow | 1 | [AWOP-17-09-C1](./17-phase-2/tickets/AWOP-17-09-C1.md)、[AWOP-17-05-C3](./17-phase-2/tickets/AWOP-17-05-C3.md) | `DONE` |
| [AWOP-17-09-C6 両CLIでの候補照会と明示受領](./17-phase-2/tickets/AWOP-17-09-C6.md) | awop-runner | 2 | [AWOP-17-09-C1](./17-phase-2/tickets/AWOP-17-09-C1.md) | `DONE` |
| [AWOP-17-10-C1 修正履歴と本人の指示の契約](./17-phase-2/tickets/AWOP-17-10-C1.md) | awop-protocol | 2 | [AWOP-17-09-C1](./17-phase-2/tickets/AWOP-17-09-C1.md) | `DONE` |
| [AWOP-17-10-C7 検証と評価の履歴を同じ修正回数で記録する](./17-phase-2/tickets/AWOP-17-10-C7.md) | awop-protocol | 2 | [AWOP-17-09-C1](./17-phase-2/tickets/AWOP-17-09-C1.md) | `DONE` |
| [AWOP-17-17-C1 TypeScript・JavaScriptの宣言と参照](./17-phase-2/tickets/AWOP-17-17-C1.md) | awop-runner | 3 | [AWOP-17-15-C4](./17-phase-2/tickets/AWOP-17-15-C4.md) | `DONE` |
| [AWOP-17-17-C2 Rustの宣言と参照](./17-phase-2/tickets/AWOP-17-17-C2.md) | awop-runner | 4 | [AWOP-17-15-C4](./17-phase-2/tickets/AWOP-17-15-C4.md) | `DONE` |
| [AWOP-17-17-C3 Goの宣言と参照](./17-phase-2/tickets/AWOP-17-17-C3.md) | awop-runner | 4 | [AWOP-17-15-C4](./17-phase-2/tickets/AWOP-17-15-C4.md) | `DONE` |
| [AWOP-17-17-C4 Pythonの宣言と参照](./17-phase-2/tickets/AWOP-17-17-C4.md) | awop-runner | 4 | [AWOP-17-15-C4](./17-phase-2/tickets/AWOP-17-15-C4.md) | `DONE` |
| [AWOP-17-17-C5 Java・Kotlinの宣言と参照](./17-phase-2/tickets/AWOP-17-17-C5.md) | awop-runner | 5 | [AWOP-17-15-C4](./17-phase-2/tickets/AWOP-17-15-C4.md) | `DONE` |
| [AWOP-17-17-C6 C・C++の宣言と参照](./17-phase-2/tickets/AWOP-17-17-C6.md) | awop-runner | 5 | [AWOP-17-15-C4](./17-phase-2/tickets/AWOP-17-15-C4.md) | `DONE` |
| [AWOP-17-17-C7 C#の宣言と参照](./17-phase-2/tickets/AWOP-17-17-C7.md) | awop-runner | 4 | [AWOP-17-15-C4](./17-phase-2/tickets/AWOP-17-15-C4.md) | `DONE` |
| [AWOP-17-17-C8 PHPの宣言と参照](./17-phase-2/tickets/AWOP-17-17-C8.md) | awop-runner | 4 | [AWOP-17-15-C4](./17-phase-2/tickets/AWOP-17-15-C4.md) | `DONE` |
| [AWOP-17-17-C9 Swiftの宣言と参照](./17-phase-2/tickets/AWOP-17-17-C9.md) | awop-runner | 4 | [AWOP-17-15-C4](./17-phase-2/tickets/AWOP-17-15-C4.md) | `DONE` |
| [AWOP-17-17-C10 Rubyの宣言と参照](./17-phase-2/tickets/AWOP-17-17-C10.md) | awop-runner | 4 | [AWOP-17-15-C4](./17-phase-2/tickets/AWOP-17-15-C4.md) | `DONE` |
| [AWOP-17-19-C6 本体改善の確認方法だけを提案する](./17-phase-2/tickets/AWOP-17-19-C6.md) | awop-runner | 3 | [AWOP-17-19-C2](./17-phase-2/tickets/AWOP-17-19-C2.md) | `DONE` |
| [AWOP-17-19-C10 本体提案の記録と見送り・優先順位の契約](./17-phase-2/tickets/AWOP-17-19-C10.md) | awop-protocol | 3 | [AWOP-17-19-C2](./17-phase-2/tickets/AWOP-17-19-C2.md) | `DONE` |
| [AWOP-17-19-C18 報告前の元提案を訂正するAPI契約](./17-phase-2/tickets/AWOP-17-19-C18.md) | awop-protocol | 2 | [AWOP-17-19-C2](./17-phase-2/tickets/AWOP-17-19-C2.md) | `DONE` |
| [AWOP-17-20-C3 本番スケジュール、世代保持と失敗通知](./17-phase-2/tickets/AWOP-17-20-C3.md) | awop-control-plane | 4 | [AWOP-17-20-C1](./17-phase-2/tickets/AWOP-17-20-C1.md)、[AWOP-17-20-C2](./17-phase-2/tickets/AWOP-17-20-C2.md) | `DONE` |
| [AWOP-17-20-C10 削除の応答を失ったバックアップの世代整理を再開する](./17-phase-2/tickets/AWOP-17-20-C10.md) | awop-control-plane | 2 | [AWOP-17-20-C1](./17-phase-2/tickets/AWOP-17-20-C1.md)、[AWOP-17-20-C2](./17-phase-2/tickets/AWOP-17-20-C2.md) | `DONE` |
| [AWOP-17-20-C8 開発チーム全員へのバックアップ通知の閲覧契約](./17-phase-2/tickets/AWOP-17-20-C8.md) | awop-protocol | 1 | [AWOP-17-20-C1](./17-phase-2/tickets/AWOP-17-20-C1.md)、[AWOP-17-20-C2](./17-phase-2/tickets/AWOP-17-20-C2.md) | `DONE` |
| [AWOP-17-20-C9 開発チームの所属変更とバックアップ通知の表示](./17-phase-2/tickets/AWOP-17-20-C9.md) | awop-web | 1 | [AWOP-17-20-C4](./17-phase-2/tickets/AWOP-17-20-C4.md)、[AWOP-17-20-C2](./17-phase-2/tickets/AWOP-17-20-C2.md) | `DONE` |
| [AWOP-17-22-C3 Staging入口とログイン復帰経路](./17-phase-2/tickets/AWOP-17-22-C3.md) | awop-ops | 3 | [AWOP-17-22-C2](./17-phase-2/tickets/AWOP-17-22-C2.md)、[AWOP-17-02-C3](./17-phase-2/tickets/AWOP-17-02-C3.md) | `DONE` |

### R2-W04

| 実行単位 | 担当 | 人日 | 先行チケット | 状態 |
| --- | --- | ---: | --- | --- |
| [AWOP-17-03-C3 削除の確定と保留中の操作制限](./17-phase-2/tickets/AWOP-17-03-C3.md) | awop-control-plane | 5 | [AWOP-17-03-C1](./17-phase-2/tickets/AWOP-17-03-C1.md)、[AWOP-17-03-C2](./17-phase-2/tickets/AWOP-17-03-C2.md)、[AWOP-17-20-C2](./17-phase-2/tickets/AWOP-17-20-C2.md)、[AWOP-17-02-C4](./17-phase-2/tickets/AWOP-17-02-C4.md)、[AWOP-17-01-C2](./17-phase-2/tickets/AWOP-17-01-C2.md) | `DONE` |
| [AWOP-17-05-C5 調査待ちとチケット関係図](./17-phase-2/tickets/AWOP-17-05-C5.md) | awop-web | 3 | [AWOP-17-05-C1](./17-phase-2/tickets/AWOP-17-05-C1.md)、[AWOP-17-04-C5](./17-phase-2/tickets/AWOP-17-04-C5.md)、[AWOP-17-03-C4](./17-phase-2/tickets/AWOP-17-03-C4.md) | `DONE` |
| [AWOP-17-07-C3 Mac版の導入・更新・解除の案内](./17-phase-2/tickets/AWOP-17-07-C3.md) | awop-web | 2 | [AWOP-17-06-C4](./17-phase-2/tickets/AWOP-17-06-C4.md) | `DONE` |
| [AWOP-17-08-C4 ターミナルでの登録・実行許可・状態照会](./17-phase-2/tickets/AWOP-17-08-C4.md) | awop-runner | 4 | [AWOP-17-08-C8](./17-phase-2/tickets/AWOP-17-08-C8.md)、[AWOP-17-08-C2](./17-phase-2/tickets/AWOP-17-08-C2.md)、[AWOP-17-08-C3](./17-phase-2/tickets/AWOP-17-08-C3.md)、[AWOP-17-06-C3](./17-phase-2/tickets/AWOP-17-06-C3.md) | `DONE` |
| [AWOP-17-08-C6 コンテナ向けの導入案内と状態表示](./17-phase-2/tickets/AWOP-17-08-C6.md) | awop-web | 2 | [AWOP-17-08-C1](./17-phase-2/tickets/AWOP-17-08-C1.md)、[AWOP-17-06-C4](./17-phase-2/tickets/AWOP-17-06-C4.md) | `DONE` |
| [AWOP-17-08-C10 通常TaskでのAI CLIとテストの実行制限](./17-phase-2/tickets/AWOP-17-08-C10.md) | awop-runner | 5 | [AWOP-17-08-C3](./17-phase-2/tickets/AWOP-17-08-C3.md)、[AWOP-17-08-C8](./17-phase-2/tickets/AWOP-17-08-C8.md)、[AWOP-17-09-C6](./17-phase-2/tickets/AWOP-17-09-C6.md)、[AWOP-17-18-C12](./17-phase-2/tickets/AWOP-17-18-C12.md) | `DONE` |
| [AWOP-17-08-C11 Runnerごとの実行枠と秘密情報の並列検査](./17-phase-2/tickets/AWOP-17-08-C11.md) | awop-runner | 5 | [AWOP-17-08-C3](./17-phase-2/tickets/AWOP-17-08-C3.md)、[AWOP-17-08-C8](./17-phase-2/tickets/AWOP-17-08-C8.md)、[AWOP-17-09-C6](./17-phase-2/tickets/AWOP-17-09-C6.md) | `DONE` |
| [AWOP-17-09-C3 受領時の再判定と予約](./17-phase-2/tickets/AWOP-17-09-C3.md) | awop-workflow | 5 | [AWOP-17-09-C2](./17-phase-2/tickets/AWOP-17-09-C2.md) | `DONE` |
| [AWOP-17-10-C4 差し戻しの根拠と次の修正案](./17-phase-2/tickets/AWOP-17-10-C4.md) | awop-runner | 4 | [AWOP-17-10-C1](./17-phase-2/tickets/AWOP-17-10-C1.md)、[AWOP-17-05-C2](./17-phase-2/tickets/AWOP-17-05-C2.md) | `DONE` |
| [AWOP-17-11-C1 範囲追加・再承認・再開条件の契約](./17-phase-2/tickets/AWOP-17-11-C1.md) | awop-protocol | 3 | [AWOP-17-10-C1](./17-phase-2/tickets/AWOP-17-10-C1.md) | `DONE` |
| [AWOP-17-13-C2 実行した手順とモデルの結果契約](./17-phase-2/tickets/AWOP-17-13-C2.md) | awop-protocol | 2 | [AWOP-17-10-C1](./17-phase-2/tickets/AWOP-17-10-C1.md) | `DONE` |
| [AWOP-17-18-C8 改善解析と「AIからの提案」画面](./17-phase-2/tickets/AWOP-17-18-C8.md) | awop-web | 4 | [AWOP-17-18-C2](./17-phase-2/tickets/AWOP-17-18-C2.md)、[AWOP-17-03-C4](./17-phase-2/tickets/AWOP-17-03-C4.md) | `DONE` |
| [AWOP-17-19-C8 開発管理者の問い合わせと本体改善画面](./17-phase-2/tickets/AWOP-17-19-C8.md) | awop-web | 4 | [AWOP-17-19-C2](./17-phase-2/tickets/AWOP-17-19-C2.md)、[AWOP-17-19-C10](./17-phase-2/tickets/AWOP-17-19-C10.md) | `DONE` |

### R2-W05

| 実行単位 | 担当 | 人日 | 先行チケット | 状態 |
| --- | --- | ---: | --- | --- |
| [AWOP-17-03-C5 削除が確定しない場合の運営手順](./17-phase-2/tickets/AWOP-17-03-C5.md) | ai-worker-operations-platform | 2 | [AWOP-17-03-C3](./17-phase-2/tickets/AWOP-17-03-C3.md)、[AWOP-17-03-C4](./17-phase-2/tickets/AWOP-17-03-C4.md) | `DONE` |
| [AWOP-17-03-C7 プロジェクト削除の中断時に添付を保護する](./17-phase-2/tickets/AWOP-17-03-C7.md) | awop-control-plane | 3 | [AWOP-17-03-C3](./17-phase-2/tickets/AWOP-17-03-C3.md) | `DONE` |
| [AWOP-17-04-C3 候補の永続化と自動削除](./17-phase-2/tickets/AWOP-17-04-C3.md) | awop-control-plane | 4 | [AWOP-17-04-C2](./17-phase-2/tickets/AWOP-17-04-C2.md)、[AWOP-17-03-C3](./17-phase-2/tickets/AWOP-17-03-C3.md) | `DONE` |
| [AWOP-17-09-C5 候補・優先度編集と実行先の選択](./17-phase-2/tickets/AWOP-17-09-C5.md) | awop-web | 4 | [AWOP-17-09-C1](./17-phase-2/tickets/AWOP-17-09-C1.md)、[AWOP-17-05-C5](./17-phase-2/tickets/AWOP-17-05-C5.md)、[AWOP-17-06-C4](./17-phase-2/tickets/AWOP-17-06-C4.md)、[AWOP-17-01-C3](./17-phase-2/tickets/AWOP-17-01-C3.md) | `DONE` |
| [AWOP-17-10-C2 修正回数と待機の遷移](./17-phase-2/tickets/AWOP-17-10-C2.md) | awop-workflow | 4 | [AWOP-17-10-C1](./17-phase-2/tickets/AWOP-17-10-C1.md)、[AWOP-17-09-C3](./17-phase-2/tickets/AWOP-17-09-C3.md) | `DONE` |
| [AWOP-17-10-C8 自動修正の停止後に同じ実行での再開を防ぐ](./17-phase-2/tickets/AWOP-17-10-C8.md) | awop-runner | 1 | [AWOP-17-10-C4](./17-phase-2/tickets/AWOP-17-10-C4.md) | `DONE` |
| [AWOP-17-11-C5 追加修正の申請と作業状態の照合](./17-phase-2/tickets/AWOP-17-11-C5.md) | awop-runner | 5 | [AWOP-17-11-C1](./17-phase-2/tickets/AWOP-17-11-C1.md)、[AWOP-17-10-C4](./17-phase-2/tickets/AWOP-17-10-C4.md)、[AWOP-17-09-C6](./17-phase-2/tickets/AWOP-17-09-C6.md) | `DONE` |
| [AWOP-17-12-C1 通知種別と既読位置の契約](./17-phase-2/tickets/AWOP-17-12-C1.md) | awop-protocol | 2 | [AWOP-17-11-C1](./17-phase-2/tickets/AWOP-17-11-C1.md) | `DONE` |
| [AWOP-17-13-C3 両CLIの通常手順と読み書きの制限](./17-phase-2/tickets/AWOP-17-13-C3.md) | awop-runner | 4 | [AWOP-17-13-C2](./17-phase-2/tickets/AWOP-17-13-C2.md)、[AWOP-17-08-C3](./17-phase-2/tickets/AWOP-17-08-C3.md)、[AWOP-17-10-C4](./17-phase-2/tickets/AWOP-17-10-C4.md)、[AWOP-17-04-C4](./17-phase-2/tickets/AWOP-17-04-C4.md)、[AWOP-17-08-C10](./17-phase-2/tickets/AWOP-17-08-C10.md)、[AWOP-17-08-C4](./17-phase-2/tickets/AWOP-17-08-C4.md) | `DONE` |
| [AWOP-17-14-C1 Git操作・統合確認・監査状態の契約](./17-phase-2/tickets/AWOP-17-14-C1.md) | awop-protocol | 2 | [AWOP-17-11-C1](./17-phase-2/tickets/AWOP-17-11-C1.md) | `DONE` |
| [AWOP-17-15-C3 解析の再開判定と一括処理の制御](./17-phase-2/tickets/AWOP-17-15-C3.md) | awop-control-plane | 4 | [AWOP-17-15-C2](./17-phase-2/tickets/AWOP-17-15-C2.md)、[AWOP-17-02-C4](./17-phase-2/tickets/AWOP-17-02-C4.md)、[AWOP-17-03-C3](./17-phase-2/tickets/AWOP-17-03-C3.md) | `DONE` |
| [AWOP-17-19-C11 開いている問い合わせの報告元を再取得する](./17-phase-2/tickets/AWOP-17-19-C11.md) | awop-web | 1 | [AWOP-17-19-C8](./17-phase-2/tickets/AWOP-17-19-C8.md) | `DONE` |
| [AWOP-17-19-C7 顧客側の報告確認と取消し](./17-phase-2/tickets/AWOP-17-19-C7.md) | awop-web | 3 | [AWOP-17-19-C2](./17-phase-2/tickets/AWOP-17-19-C2.md)、[AWOP-17-18-C8](./17-phase-2/tickets/AWOP-17-18-C8.md)、[AWOP-17-19-C18](./17-phase-2/tickets/AWOP-17-19-C18.md) | `DONE` |
| [AWOP-17-19-C12 AWOP管理者の権限と管理者設定のAPI契約](./17-phase-2/tickets/AWOP-17-19-C12.md) | awop-protocol | 3 | [AWOP-17-19-C8](./17-phase-2/tickets/AWOP-17-19-C8.md)、[AWOP-17-19-C10](./17-phase-2/tickets/AWOP-17-19-C10.md) | `DONE` |

### R2-W06

| 実行単位 | 担当 | 人日 | 先行チケット | 状態 |
| --- | --- | ---: | --- | --- |
| [AWOP-17-03-C8 添付の消去完了を運用コマンドでも確認する](./17-phase-2/tickets/AWOP-17-03-C8.md) | awop-control-plane | 2 | [AWOP-17-03-C7](./17-phase-2/tickets/AWOP-17-03-C7.md) | `DONE` |
| [AWOP-17-04-C6 下書きから別の相談を始める操作の定義](./17-phase-2/tickets/AWOP-17-04-C6.md) | awop-protocol | 2 | [AWOP-17-04-C1](./17-phase-2/tickets/AWOP-17-04-C1.md)、[AWOP-17-04-C3](./17-phase-2/tickets/AWOP-17-04-C3.md)、[AWOP-17-04-C4](./17-phase-2/tickets/AWOP-17-04-C4.md)、[AWOP-17-04-C5](./17-phase-2/tickets/AWOP-17-04-C5.md) | `DONE` |
| [AWOP-17-05-C4 調査結果の検証と同一IDへの反映](./17-phase-2/tickets/AWOP-17-05-C4.md) | awop-control-plane、awop-workflow | 5 | [AWOP-17-05-C3](./17-phase-2/tickets/AWOP-17-05-C3.md)、[AWOP-17-04-C3](./17-phase-2/tickets/AWOP-17-04-C3.md)、[AWOP-17-03-C3](./17-phase-2/tickets/AWOP-17-03-C3.md)、[AWOP-17-06-C3](./17-phase-2/tickets/AWOP-17-06-C3.md) | `DONE` |
| [AWOP-17-10-C5 Task詳細での訂正と実行指示](./17-phase-2/tickets/AWOP-17-10-C5.md) | awop-web | 2 | [AWOP-17-10-C1](./17-phase-2/tickets/AWOP-17-10-C1.md)、[AWOP-17-09-C5](./17-phase-2/tickets/AWOP-17-09-C5.md) | `DONE` |
| [AWOP-17-11-C2 契約内で続行できる作業と承認待ち](./17-phase-2/tickets/AWOP-17-11-C2.md) | awop-workflow | 4 | [AWOP-17-11-C1](./17-phase-2/tickets/AWOP-17-11-C1.md)、[AWOP-17-10-C2](./17-phase-2/tickets/AWOP-17-10-C2.md) | `DONE` |
| [AWOP-17-11-C7 送信中に止まった追加変更申請を同じ内容で再送する](./17-phase-2/tickets/AWOP-17-11-C7.md) | awop-runner | 2 | [AWOP-17-11-C5](./17-phase-2/tickets/AWOP-17-11-C5.md) | `DONE` |
| [AWOP-17-13-C4 Evaluatorから調査・実装へ確認手順を展開](./17-phase-2/tickets/AWOP-17-13-C4.md) | awop-runner | 4 | [AWOP-17-13-C1](./17-phase-2/tickets/AWOP-17-13-C1.md)、[AWOP-17-13-C3](./17-phase-2/tickets/AWOP-17-13-C3.md)、[AWOP-17-11-C5](./17-phase-2/tickets/AWOP-17-11-C5.md) | `DONE` |
| [AWOP-17-14-C2 本人のGit認証と通知欠落後の照合](./17-phase-2/tickets/AWOP-17-14-C2.md) | awop-runner | 5 | [AWOP-17-14-C1](./17-phase-2/tickets/AWOP-17-14-C1.md)、[AWOP-17-01-C4](./17-phase-2/tickets/AWOP-17-01-C4.md) | `DONE` |
| [AWOP-17-14-C6 自動操作の設定と手動の統合確認](./17-phase-2/tickets/AWOP-17-14-C6.md) | awop-web | 3 | [AWOP-17-14-C1](./17-phase-2/tickets/AWOP-17-14-C1.md) | `DONE` |
| [AWOP-17-14-C8 Git操作ごとに受領者と提出先を照会するAPI](./17-phase-2/tickets/AWOP-17-14-C8.md) | awop-protocol | 2 | [AWOP-17-14-C1](./17-phase-2/tickets/AWOP-17-14-C1.md) | `DONE` |
| [AWOP-17-14-C10 CLIの利用申請と本人の許可を照合する共通API](./17-phase-2/tickets/AWOP-17-14-C10.md) | awop-protocol | 2 | [AWOP-17-14-C1](./17-phase-2/tickets/AWOP-17-14-C1.md)、[AWOP-17-09-C6](./17-phase-2/tickets/AWOP-17-09-C6.md) | `DONE` |
| [AWOP-17-15-C11 一括再解析した下書きを続けて確定する](./17-phase-2/tickets/AWOP-17-15-C11.md) | awop-control-plane | 3 | [AWOP-17-15-C2](./17-phase-2/tickets/AWOP-17-15-C2.md)、[AWOP-17-15-C3](./17-phase-2/tickets/AWOP-17-15-C3.md) | `DONE` |
| [AWOP-17-18-C3 手戻りの発生日と出典の判定](./17-phase-2/tickets/AWOP-17-18-C3.md) | awop-workflow | 4 | [AWOP-17-18-C2](./17-phase-2/tickets/AWOP-17-18-C2.md)、[AWOP-17-10-C2](./17-phase-2/tickets/AWOP-17-10-C2.md) | `DONE` |
| [AWOP-17-18-C5 開発中の検出と読取専用の改善解析](./17-phase-2/tickets/AWOP-17-18-C5.md) | awop-runner | 4 | [AWOP-17-18-C2](./17-phase-2/tickets/AWOP-17-18-C2.md)、[AWOP-17-13-C3](./17-phase-2/tickets/AWOP-17-13-C3.md)、[AWOP-17-15-C4](./17-phase-2/tickets/AWOP-17-15-C4.md)、[AWOP-17-11-C5](./17-phase-2/tickets/AWOP-17-11-C5.md) | `DONE` |
| [AWOP-17-19-C13 管理者登録の保存と初回登録・復旧コマンド](./17-phase-2/tickets/AWOP-17-19-C13.md) | awop-control-plane | 5 | [AWOP-17-19-C12](./17-phase-2/tickets/AWOP-17-19-C12.md) | `DONE` |
| [AWOP-17-19-C16 管理画面のログインとセッションを分ける](./17-phase-2/tickets/AWOP-17-19-C16.md) | awop-control-plane | 5 | [AWOP-17-19-C12](./17-phase-2/tickets/AWOP-17-19-C12.md) | `DONE` |
| [AWOP-17-23-C2 Checkpoint・作業状態・操作の照合](./17-phase-2/tickets/AWOP-17-23-C2.md) | awop-runner | 3 | [AWOP-17-11-C5](./17-phase-2/tickets/AWOP-17-11-C5.md) | `DONE` |

### R2-W07

| 実行単位 | 担当 | 人日 | 先行チケット | 状態 |
| --- | --- | ---: | --- | --- |
| [AWOP-17-04-C7 下書きから新しい相談を一度だけ保存する](./17-phase-2/tickets/AWOP-17-04-C7.md) | awop-control-plane | 4 | [AWOP-17-04-C3](./17-phase-2/tickets/AWOP-17-04-C3.md)、[AWOP-17-04-C6](./17-phase-2/tickets/AWOP-17-04-C6.md) | `DONE` |
| [AWOP-17-04-C8 確認した下書きから別の相談を開く](./17-phase-2/tickets/AWOP-17-04-C8.md) | awop-web | 2 | [AWOP-17-04-C5](./17-phase-2/tickets/AWOP-17-04-C5.md)、[AWOP-17-04-C6](./17-phase-2/tickets/AWOP-17-04-C6.md) | `DONE` |
| [AWOP-17-04-C9 両CLIで確認した下書きから別の相談を始める](./17-phase-2/tickets/AWOP-17-04-C9.md) | awop-runner | 2 | [AWOP-17-04-C4](./17-phase-2/tickets/AWOP-17-04-C4.md)、[AWOP-17-04-C6](./17-phase-2/tickets/AWOP-17-04-C6.md) | `DONE` |
| [AWOP-17-08-C5 自動起動・更新・解除のライフサイクル](./17-phase-2/tickets/AWOP-17-08-C5.md) | awop-runner | 5 | [AWOP-17-08-C8](./17-phase-2/tickets/AWOP-17-08-C8.md)、[AWOP-17-08-C4](./17-phase-2/tickets/AWOP-17-08-C4.md)、[AWOP-17-23-C2](./17-phase-2/tickets/AWOP-17-23-C2.md)、[AWOP-17-08-C10](./17-phase-2/tickets/AWOP-17-08-C10.md)、[AWOP-17-13-C3](./17-phase-2/tickets/AWOP-17-13-C3.md) | `DONE` |
| [AWOP-17-09-C4 候補照会と受領のサーバー処理](./17-phase-2/tickets/AWOP-17-09-C4.md) | awop-control-plane | 5 | [AWOP-17-09-C3](./17-phase-2/tickets/AWOP-17-09-C3.md)、[AWOP-17-06-C3](./17-phase-2/tickets/AWOP-17-06-C3.md)、[AWOP-17-05-C4](./17-phase-2/tickets/AWOP-17-05-C4.md)、[AWOP-17-03-C3](./17-phase-2/tickets/AWOP-17-03-C3.md)、[AWOP-17-01-C2](./17-phase-2/tickets/AWOP-17-01-C2.md)、[AWOP-17-04-C3](./17-phase-2/tickets/AWOP-17-04-C3.md) | `DONE` |
| [AWOP-17-11-C3 再承認時の全停止と再開の一意性](./17-phase-2/tickets/AWOP-17-11-C3.md) | awop-workflow | 4 | [AWOP-17-11-C2](./17-phase-2/tickets/AWOP-17-11-C2.md) | `DONE` |
| [AWOP-17-11-C6 追加修正の判断と計画見直し画面](./17-phase-2/tickets/AWOP-17-11-C6.md) | awop-web | 4 | [AWOP-17-11-C1](./17-phase-2/tickets/AWOP-17-11-C1.md)、[AWOP-17-10-C5](./17-phase-2/tickets/AWOP-17-10-C5.md) | `DONE` |
| [AWOP-17-14-C3 PRの提出先への統合確認](./17-phase-2/tickets/AWOP-17-14-C3.md) | awop-runner | 4 | [AWOP-17-14-C2](./17-phase-2/tickets/AWOP-17-14-C2.md) | `DONE` |
| [AWOP-17-14-C9 受領時の提出先を保存し、Git操作の直前に照合する](./17-phase-2/tickets/AWOP-17-14-C9.md) | awop-control-plane | 5 | [AWOP-17-14-C8](./17-phase-2/tickets/AWOP-17-14-C8.md)、[AWOP-17-14-C10](./17-phase-2/tickets/AWOP-17-14-C10.md) | `DONE` |
| [AWOP-17-14-C11 CLIから利用許可を申請し、本人の受領に使う](./17-phase-2/tickets/AWOP-17-14-C11.md) | awop-runner | 3 | [AWOP-17-14-C10](./17-phase-2/tickets/AWOP-17-14-C10.md)、[AWOP-17-14-C2](./17-phase-2/tickets/AWOP-17-14-C2.md) | `DONE` |
| [AWOP-17-14-C12 Webで本人がCLIの利用を許可・取り消す](./17-phase-2/tickets/AWOP-17-14-C12.md) | awop-web | 2 | [AWOP-17-14-C10](./17-phase-2/tickets/AWOP-17-14-C10.md)、[AWOP-17-14-C6](./17-phase-2/tickets/AWOP-17-14-C6.md) | `DONE` |
| [AWOP-17-14-C14 検証と評価の結果を対にしてGit操作の前に照合する](./17-phase-2/tickets/AWOP-17-14-C14.md) | awop-runner | 3 | [AWOP-17-14-C2](./17-phase-2/tickets/AWOP-17-14-C2.md)、[AWOP-17-14-C8](./17-phase-2/tickets/AWOP-17-14-C8.md) | `DONE` |
| [AWOP-17-14-C15 更新前の受領と提出先を確認するWeb用の契約](./17-phase-2/tickets/AWOP-17-14-C15.md) | awop-protocol | 2 | [AWOP-17-14-C8](./17-phase-2/tickets/AWOP-17-14-C8.md) | `DONE` |
| [AWOP-17-18-C4 本人のRunnerへの解析予約と停止](./17-phase-2/tickets/AWOP-17-18-C4.md) | awop-control-plane | 5 | [AWOP-17-18-C3](./17-phase-2/tickets/AWOP-17-18-C3.md)、[AWOP-17-03-C3](./17-phase-2/tickets/AWOP-17-03-C3.md)、[AWOP-17-06-C3](./17-phase-2/tickets/AWOP-17-06-C3.md)、[AWOP-17-15-C3](./17-phase-2/tickets/AWOP-17-15-C3.md) | `DONE` |
| [AWOP-17-19-C14 管理者設定の受付と管理操作の認可](./17-phase-2/tickets/AWOP-17-19-C14.md) | awop-control-plane | 4 | [AWOP-17-19-C12](./17-phase-2/tickets/AWOP-17-19-C12.md)、[AWOP-17-19-C13](./17-phase-2/tickets/AWOP-17-19-C13.md)、[AWOP-17-19-C16](./17-phase-2/tickets/AWOP-17-19-C16.md) | `DONE` |

### R2-W08

| 実行単位 | 担当 | 人日 | 先行チケット | 状態 |
| --- | --- | ---: | --- | --- |
| [AWOP-17-04-C10 再接続後も下書きを開いて相談を始める](./17-phase-2/tickets/AWOP-17-04-C10.md) | awop-control-plane | 3 | [AWOP-17-04-C7](./17-phase-2/tickets/AWOP-17-04-C7.md) | `DONE` |
| [AWOP-17-04-C11 別の相談を開き直して選んだ内容を承認する](./17-phase-2/tickets/AWOP-17-04-C11.md) | awop-web | 2 | [AWOP-17-04-C8](./17-phase-2/tickets/AWOP-17-04-C8.md) | `DONE` |
| [AWOP-17-10-C3 修正履歴の保存と再指示の確定](./17-phase-2/tickets/AWOP-17-10-C3.md) | awop-control-plane | 4 | [AWOP-17-10-C2](./17-phase-2/tickets/AWOP-17-10-C2.md)、[AWOP-17-09-C4](./17-phase-2/tickets/AWOP-17-09-C4.md) | `DONE` |
| [AWOP-17-10-C10 保留中の再指示が別の作業の再開を妨げないようにする](./17-phase-2/tickets/AWOP-17-10-C10.md) | awop-control-plane | 3 | [AWOP-17-10-C2](./17-phase-2/tickets/AWOP-17-10-C2.md)、[AWOP-17-09-C4](./17-phase-2/tickets/AWOP-17-09-C4.md) | `DONE` |
| [AWOP-17-12-C3 未読印と開いている端末のトースト](./17-phase-2/tickets/AWOP-17-12-C3.md) | awop-web | 2 | [AWOP-17-12-C1](./17-phase-2/tickets/AWOP-17-12-C1.md)、[AWOP-17-11-C6](./17-phase-2/tickets/AWOP-17-11-C6.md) | `DONE` |
| [AWOP-17-12-C5 詳細を開いたときの通知位置を確定し、後着を未読に保つ](./17-phase-2/tickets/AWOP-17-12-C5.md) | awop-web | 2 | [AWOP-17-12-C1](./17-phase-2/tickets/AWOP-17-12-C1.md)、[AWOP-17-11-C6](./17-phase-2/tickets/AWOP-17-11-C6.md) | `DONE` |
| [AWOP-17-14-C4 変更の有無による完了条件の分岐](./17-phase-2/tickets/AWOP-17-14-C4.md) | awop-workflow | 4 | [AWOP-17-14-C1](./17-phase-2/tickets/AWOP-17-14-C1.md)、[AWOP-17-11-C3](./17-phase-2/tickets/AWOP-17-11-C3.md) | `DONE` |
| [AWOP-17-14-C21 複数リポジトリの空差分と統合結果を合わせて完了を判定する](./17-phase-2/tickets/AWOP-17-14-C21.md) | awop-workflow | 4 | [AWOP-17-14-C1](./17-phase-2/tickets/AWOP-17-14-C1.md)、[AWOP-17-11-C3](./17-phase-2/tickets/AWOP-17-11-C3.md) | `DONE` |
| [AWOP-17-14-C13 ドラフトPRの発行と照会で受領者と提出先を照合する](./17-phase-2/tickets/AWOP-17-14-C13.md) | awop-control-plane | 3 | [AWOP-17-14-C9](./17-phase-2/tickets/AWOP-17-14-C9.md) | `DONE` |
| [AWOP-17-14-C17 更新前に受領したチケットの提出先を確認して操作を再開する](./17-phase-2/tickets/AWOP-17-14-C17.md) | awop-web | 3 | [AWOP-17-14-C15](./17-phase-2/tickets/AWOP-17-14-C15.md)、[AWOP-17-14-C6](./17-phase-2/tickets/AWOP-17-14-C6.md) | `DONE` |
| [AWOP-17-14-C19 通常工程の検証と評価の結果をそのままGit操作の照合に使う](./17-phase-2/tickets/AWOP-17-14-C19.md) | awop-runner | 5 | [AWOP-17-14-C14](./17-phase-2/tickets/AWOP-17-14-C14.md) | `DONE` |
| [AWOP-17-16-C1 統合した差分と周辺ノードの再解析](./17-phase-2/tickets/AWOP-17-16-C1.md) | awop-runner | 4 | [AWOP-17-14-C3](./17-phase-2/tickets/AWOP-17-14-C3.md)、[AWOP-17-15-C4](./17-phase-2/tickets/AWOP-17-15-C4.md) | `DONE` |
| [AWOP-17-16-C7 増分解析で追加・削除した参照と解析範囲をまたぐ依存を照合する](./17-phase-2/tickets/AWOP-17-16-C7.md) | awop-runner | 3 | [AWOP-17-14-C3](./17-phase-2/tickets/AWOP-17-14-C3.md)、[AWOP-17-15-C4](./17-phase-2/tickets/AWOP-17-15-C4.md) | `DONE` |
| [AWOP-17-16-C8 未解決の外部参照があっても確定できる依存の変更を反映する](./17-phase-2/tickets/AWOP-17-16-C8.md) | awop-runner | 3 | [AWOP-17-14-C3](./17-phase-2/tickets/AWOP-17-14-C3.md)、[AWOP-17-15-C4](./17-phase-2/tickets/AWOP-17-15-C4.md) | `DONE` |
| [AWOP-17-16-C9 Rustの標準名と同名のローカル定義を区別する](./17-phase-2/tickets/AWOP-17-16-C9.md) | awop-runner | 2 | [AWOP-17-14-C3](./17-phase-2/tickets/AWOP-17-14-C3.md)、[AWOP-17-15-C4](./17-phase-2/tickets/AWOP-17-15-C4.md) | `DONE` |
| [AWOP-17-18-C6 提案・出典の集約と改善後の再発](./17-phase-2/tickets/AWOP-17-18-C6.md) | awop-control-plane | 5 | [AWOP-17-18-C4](./17-phase-2/tickets/AWOP-17-18-C4.md)、[AWOP-17-18-C5](./17-phase-2/tickets/AWOP-17-18-C5.md) | `DONE` |
| [AWOP-17-19-C15 AWOP管理の入口と管理者設定の画面](./17-phase-2/tickets/AWOP-17-19-C15.md) | awop-web | 4 | [AWOP-17-19-C11](./17-phase-2/tickets/AWOP-17-19-C11.md)、[AWOP-17-19-C12](./17-phase-2/tickets/AWOP-17-19-C12.md)、[AWOP-17-19-C14](./17-phase-2/tickets/AWOP-17-19-C14.md) | `DONE` |
| [AWOP-17-21-C1 処理の集中箇所と比較条件の記録](./17-phase-2/tickets/AWOP-17-21-C1.md) | ai-worker-operations-platform | 3 | [AWOP-17-15-C3](./17-phase-2/tickets/AWOP-17-15-C3.md)、[AWOP-17-15-C6](./17-phase-2/tickets/AWOP-17-15-C6.md)、[AWOP-17-18-C4](./17-phase-2/tickets/AWOP-17-18-C4.md)、[AWOP-17-18-C8](./17-phase-2/tickets/AWOP-17-18-C8.md)、[AWOP-17-18-C5](./17-phase-2/tickets/AWOP-17-18-C5.md)、[AWOP-17-15-C4](./17-phase-2/tickets/AWOP-17-15-C4.md) | `DONE` |

### R2-W09

| 実行単位 | 担当 | 人日 | 先行チケット | 状態 |
| --- | --- | ---: | --- | --- |
| [AWOP-17-10-C9 新しい実行に自動修正の履歴を引き継ぐ](./17-phase-2/tickets/AWOP-17-10-C9.md) | awop-runner | 4 | [AWOP-17-10-C3](./17-phase-2/tickets/AWOP-17-10-C3.md)、[AWOP-17-10-C8](./17-phase-2/tickets/AWOP-17-10-C8.md) | `DONE` |
| [AWOP-17-10-C11 通信断が続いたときに実装結果と中断履歴を照合する](./17-phase-2/tickets/AWOP-17-10-C11.md) | awop-runner | 3 | [AWOP-17-10-C9](./17-phase-2/tickets/AWOP-17-10-C9.md) | `DONE` |
| [AWOP-17-10-C12 通常復旧を指示するCLIの本人確認を公開仕様に明記する](./17-phase-2/tickets/AWOP-17-10-C12.md) | awop-protocol | 1 | [AWOP-17-10-C9](./17-phase-2/tickets/AWOP-17-10-C9.md) | `DONE` |
| [AWOP-17-11-C8 再承認後の本人確認と計画の受け渡し](./17-phase-2/tickets/AWOP-17-11-C8.md) | awop-protocol | 3 | [AWOP-17-11-C1](./17-phase-2/tickets/AWOP-17-11-C1.md)、[AWOP-17-11-C5](./17-phase-2/tickets/AWOP-17-11-C5.md) | `DONE` |
| [AWOP-17-19-C19 報告者本人への受付通知の公開定義](./17-phase-2/tickets/AWOP-17-19-C19.md) | awop-protocol | 2 | [AWOP-17-19-C2](./17-phase-2/tickets/AWOP-17-19-C2.md)、[AWOP-17-19-C18](./17-phase-2/tickets/AWOP-17-19-C18.md) | `DONE` |
| [AWOP-17-11-C9 受領時のRunnerで計画を見直して再開する](./17-phase-2/tickets/AWOP-17-11-C9.md) | awop-runner | 5 | [AWOP-17-11-C8](./17-phase-2/tickets/AWOP-17-11-C8.md)、[AWOP-17-11-C7](./17-phase-2/tickets/AWOP-17-11-C7.md) | `DONE` |
| [AWOP-17-19-C20 お知らせで自分の報告の受付を確認する](./17-phase-2/tickets/AWOP-17-19-C20.md) | awop-web | 3 | [AWOP-17-19-C19](./17-phase-2/tickets/AWOP-17-19-C19.md)、[AWOP-17-19-C7](./17-phase-2/tickets/AWOP-17-19-C7.md) | `DONE` |
| [AWOP-17-11-C4 コメント・判断・新計画を停止したTaskへ接続](./17-phase-2/tickets/AWOP-17-11-C4.md) | awop-control-plane | 5 | [AWOP-17-11-C3](./17-phase-2/tickets/AWOP-17-11-C3.md)、[AWOP-17-10-C3](./17-phase-2/tickets/AWOP-17-10-C3.md)、[AWOP-17-11-C8](./17-phase-2/tickets/AWOP-17-11-C8.md) | `DONE` |
| [AWOP-17-13-C5 工程別の分析記録と結果の照合](./17-phase-2/tickets/AWOP-17-13-C5.md) | awop-control-plane | 3 | [AWOP-17-13-C2](./17-phase-2/tickets/AWOP-17-13-C2.md)、[AWOP-17-10-C3](./17-phase-2/tickets/AWOP-17-10-C3.md) | `DONE` |
| [AWOP-17-14-C16 更新前に受領した本人が提出先を確認し、同じ実行を再開する](./17-phase-2/tickets/AWOP-17-14-C16.md) | awop-control-plane | 5 | [AWOP-17-14-C13](./17-phase-2/tickets/AWOP-17-14-C13.md)、[AWOP-17-14-C15](./17-phase-2/tickets/AWOP-17-14-C15.md) | `DONE` |
| [AWOP-17-14-C22 受領・再選択・再開でPRの提出先を検証記録に結び付ける](./17-phase-2/tickets/AWOP-17-14-C22.md) | awop-control-plane | 3 | [AWOP-17-14-C4](./17-phase-2/tickets/AWOP-17-14-C4.md)、[AWOP-17-11-C4](./17-phase-2/tickets/AWOP-17-11-C4.md)、[AWOP-17-14-C20](./17-phase-2/tickets/AWOP-17-14-C20.md) | `DONE` |
| [AWOP-17-10-C13 通常復旧の受付で本人の許可と現在の接続を確かめる](./17-phase-2/tickets/AWOP-17-10-C13.md) | awop-control-plane | 3 | [AWOP-17-10-C9](./17-phase-2/tickets/AWOP-17-10-C9.md)、[AWOP-17-14-C22](./17-phase-2/tickets/AWOP-17-14-C22.md) | `DONE` |
| [AWOP-17-16-C3 マップ反映前の受領再判定](./17-phase-2/tickets/AWOP-17-16-C3.md) | awop-workflow | 3 | [AWOP-17-14-C4](./17-phase-2/tickets/AWOP-17-14-C4.md)、[AWOP-17-09-C3](./17-phase-2/tickets/AWOP-17-09-C3.md) | `DONE` |
| [AWOP-17-18-C7 採用から非公開の依頼を一度だけ作る](./17-phase-2/tickets/AWOP-17-18-C7.md) | awop-control-plane | 5 | [AWOP-17-18-C6](./17-phase-2/tickets/AWOP-17-18-C6.md)、[AWOP-17-18-C9](./17-phase-2/tickets/AWOP-17-18-C9.md)、[AWOP-17-10-C3](./17-phase-2/tickets/AWOP-17-10-C3.md)、[AWOP-17-10-C4](./17-phase-2/tickets/AWOP-17-10-C4.md)、[AWOP-17-18-C11](./17-phase-2/tickets/AWOP-17-18-C11.md)、[AWOP-17-18-C12](./17-phase-2/tickets/AWOP-17-18-C12.md) | `DONE` |
| [AWOP-17-19-C3 報告の固定、取消し、収集の排他](./17-phase-2/tickets/AWOP-17-19-C3.md) | awop-control-plane | 5 | [AWOP-17-19-C2](./17-phase-2/tickets/AWOP-17-19-C2.md)、[AWOP-17-18-C6](./17-phase-2/tickets/AWOP-17-18-C6.md)、[AWOP-17-03-C3](./17-phase-2/tickets/AWOP-17-03-C3.md)、[AWOP-17-19-C18](./17-phase-2/tickets/AWOP-17-19-C18.md)、[AWOP-17-19-C19](./17-phase-2/tickets/AWOP-17-19-C19.md) | `DONE` |
| [AWOP-17-19-C17 同じVPSで通常画面と管理画面の入口を分ける](./17-phase-2/tickets/AWOP-17-19-C17.md) | awop-ops | 3 | [AWOP-17-19-C14](./17-phase-2/tickets/AWOP-17-19-C14.md)、[AWOP-17-19-C15](./17-phase-2/tickets/AWOP-17-19-C15.md) | `DONE` |
| [AWOP-17-21-C3 大きなグラフの初期表示と再描画](./17-phase-2/tickets/AWOP-17-21-C3.md) | awop-web | 3 | [AWOP-17-21-C1](./17-phase-2/tickets/AWOP-17-21-C1.md)、[AWOP-17-15-C6](./17-phase-2/tickets/AWOP-17-15-C6.md) | `DONE` |
| [AWOP-17-16-C10 先行作業が変更なしで完了した後に受領できるようにする](./17-phase-2/tickets/AWOP-17-16-C10.md) | awop-workflow、awop-control-plane | 3 | [AWOP-17-16-C3](./17-phase-2/tickets/AWOP-17-16-C3.md) | `DONE` |
| [AWOP-17-18-C13 改善提案を採用したプロジェクトを削除し、復元時にも除外する](./17-phase-2/tickets/AWOP-17-18-C13.md) | awop-control-plane | 3 | [AWOP-17-18-C7](./17-phase-2/tickets/AWOP-17-18-C7.md) | `DONE` |

### R2-W10

| 実行単位 | 担当 | 人日 | 先行チケット | 状態 |
| --- | --- | ---: | --- | --- |
| [AWOP-17-12-C2 本人だけへの配信と既読位置の保存](./17-phase-2/tickets/AWOP-17-12-C2.md) | awop-control-plane | 4 | [AWOP-17-12-C1](./17-phase-2/tickets/AWOP-17-12-C1.md)、[AWOP-17-11-C4](./17-phase-2/tickets/AWOP-17-11-C4.md) | `DONE` |
| [AWOP-17-14-C23 PR作成後の取り込み確認専用APIを定義する](./17-phase-2/tickets/AWOP-17-14-C23.md) | awop-protocol | 2 | [AWOP-17-14-C8](./17-phase-2/tickets/AWOP-17-14-C8.md)、[AWOP-17-14-C3](./17-phase-2/tickets/AWOP-17-14-C3.md)、[AWOP-17-14-C22](./17-phase-2/tickets/AWOP-17-14-C22.md) | `DONE` |
| [AWOP-17-14-C24 複数リポジトリの受領と実行命令を照合する](./17-phase-2/tickets/AWOP-17-14-C24.md) | awop-workflow | 5 | [AWOP-17-14-C4](./17-phase-2/tickets/AWOP-17-14-C4.md)、[AWOP-17-14-C21](./17-phase-2/tickets/AWOP-17-14-C21.md)、[AWOP-17-14-C22](./17-phase-2/tickets/AWOP-17-14-C22.md) | `DONE` |
| [AWOP-17-14-C25 作成済みPRの取り込みをRunnerから自動で照会する](./17-phase-2/tickets/AWOP-17-14-C25.md) | awop-runner | 2 | [AWOP-17-14-C3](./17-phase-2/tickets/AWOP-17-14-C3.md)、[AWOP-17-14-C23](./17-phase-2/tickets/AWOP-17-14-C23.md) | `DONE` |
| [AWOP-17-14-C26 同じチケットの作業場所をリポジトリごとに分ける](./17-phase-2/tickets/AWOP-17-14-C26.md) | awop-runner | 4 | [AWOP-17-14-C25](./17-phase-2/tickets/AWOP-17-14-C25.md) | `DONE` |
| [AWOP-17-14-C27 提出先を選び直したときに検証と評価をやり直す](./17-phase-2/tickets/AWOP-17-14-C27.md) | awop-workflow | 5 | [AWOP-17-14-C22](./17-phase-2/tickets/AWOP-17-14-C22.md)、[AWOP-17-14-C24](./17-phase-2/tickets/AWOP-17-14-C24.md) | `DONE` |
| [AWOP-17-14-C28 検証命令と比較結果を同じ提出先に結び付ける](./17-phase-2/tickets/AWOP-17-14-C28.md) | awop-protocol | 2 | [AWOP-17-14-C23](./17-phase-2/tickets/AWOP-17-14-C23.md)、[AWOP-17-14-C22](./17-phase-2/tickets/AWOP-17-14-C22.md) | `DONE` |
| [AWOP-17-14-C29 検証した変更とPR提出先の差分をRunnerで確認する](./17-phase-2/tickets/AWOP-17-14-C29.md) | awop-runner | 3 | [AWOP-17-14-C28](./17-phase-2/tickets/AWOP-17-14-C28.md)、[AWOP-17-14-C26](./17-phase-2/tickets/AWOP-17-14-C26.md) | `DONE` |
| [AWOP-17-14-C30 再開後の再承認で元の作業IDを照合する](./17-phase-2/tickets/AWOP-17-14-C30.md) | awop-runner | 1 | [AWOP-17-14-C26](./17-phase-2/tickets/AWOP-17-14-C26.md)、[AWOP-17-23-C6](./17-phase-2/tickets/AWOP-17-23-C6.md) | `DONE` |
| [AWOP-17-14-C31 Linux版でも提出先の差分と再開時の検証記録を照合する](./17-phase-2/tickets/AWOP-17-14-C31.md) | awop-runner | 2 | [AWOP-17-14-C29](./17-phase-2/tickets/AWOP-17-14-C29.md)、[AWOP-17-14-C30](./17-phase-2/tickets/AWOP-17-14-C30.md) | `DONE` |
| [AWOP-17-14-C32 取り込み方法と実装チケットを照合して完了を判定する](./17-phase-2/tickets/AWOP-17-14-C32.md) | awop-workflow | 2 | [AWOP-17-14-C21](./17-phase-2/tickets/AWOP-17-14-C21.md)、[AWOP-17-14-C25](./17-phase-2/tickets/AWOP-17-14-C25.md)、[AWOP-17-14-C27](./17-phase-2/tickets/AWOP-17-14-C27.md) | `DONE` |
| [AWOP-17-14-C5 Git操作と統合確認を個別に記録する](./17-phase-2/tickets/AWOP-17-14-C5.md) | awop-control-plane | 4 | [AWOP-17-14-C4](./17-phase-2/tickets/AWOP-17-14-C4.md)、[AWOP-17-01-C2](./17-phase-2/tickets/AWOP-17-01-C2.md)、[AWOP-17-11-C4](./17-phase-2/tickets/AWOP-17-11-C4.md)、[AWOP-17-14-C3](./17-phase-2/tickets/AWOP-17-14-C3.md)、[AWOP-17-14-C8](./17-phase-2/tickets/AWOP-17-14-C8.md)、[AWOP-17-14-C22](./17-phase-2/tickets/AWOP-17-14-C22.md)、[AWOP-17-14-C23](./17-phase-2/tickets/AWOP-17-14-C23.md)、[AWOP-17-14-C24](./17-phase-2/tickets/AWOP-17-14-C24.md)、[AWOP-17-14-C25](./17-phase-2/tickets/AWOP-17-14-C25.md)、[AWOP-17-14-C26](./17-phase-2/tickets/AWOP-17-14-C26.md)、[AWOP-17-14-C27](./17-phase-2/tickets/AWOP-17-14-C27.md)、[AWOP-17-14-C28](./17-phase-2/tickets/AWOP-17-14-C28.md)、[AWOP-17-14-C29](./17-phase-2/tickets/AWOP-17-14-C29.md)、[AWOP-17-14-C32](./17-phase-2/tickets/AWOP-17-14-C32.md) | `DONE` |
| [AWOP-17-14-C18 受領記録を使って認証後の自動処理の復旧を試験する](./17-phase-2/tickets/AWOP-17-14-C18.md) | awop-control-plane | 1 | [AWOP-17-14-C16](./17-phase-2/tickets/AWOP-17-14-C16.md) | `DONE` |
| [AWOP-17-14-C20 停止した作業の再開時に本人とPR提出先を新しい実行に引き継ぐ](./17-phase-2/tickets/AWOP-17-14-C20.md) | awop-control-plane | 5 | [AWOP-17-14-C16](./17-phase-2/tickets/AWOP-17-14-C16.md) | `DONE` |
| [AWOP-17-19-C4 問い合わせの閲覧、監査、削除時の処理](./17-phase-2/tickets/AWOP-17-19-C4.md) | awop-control-plane | 5 | [AWOP-17-19-C3](./17-phase-2/tickets/AWOP-17-19-C3.md)、[AWOP-17-19-C14](./17-phase-2/tickets/AWOP-17-19-C14.md) | `DONE` |
| [AWOP-17-19-C21 報告の詳細と移動を管理者用APIにつなぐ](./17-phase-2/tickets/AWOP-17-19-C21.md) | awop-web | 1 | [AWOP-17-19-C12](./17-phase-2/tickets/AWOP-17-19-C12.md)、[AWOP-17-19-C15](./17-phase-2/tickets/AWOP-17-19-C15.md) | `DONE` |
| [AWOP-17-21-C5 新規の受付と待機からの復帰で空き枠を確認する](./17-phase-2/tickets/AWOP-17-21-C5.md) | awop-workflow | 3 | [AWOP-17-21-C1](./17-phase-2/tickets/AWOP-17-21-C1.md)、[AWOP-17-09-C4](./17-phase-2/tickets/AWOP-17-09-C4.md)、[AWOP-17-13-C5](./17-phase-2/tickets/AWOP-17-13-C5.md) | `DONE` |
| [AWOP-17-23-C5 停止と作業記録の照合結果を報告する契約](./17-phase-2/tickets/AWOP-17-23-C5.md) | awop-protocol | 2 | [AWOP-17-23-C2](./17-phase-2/tickets/AWOP-17-23-C2.md) | `DONE` |
| [AWOP-17-23-C6 再接続後に同じRunnerから旧実行の停止を報告する](./17-phase-2/tickets/AWOP-17-23-C6.md) | awop-runner | 3 | [AWOP-17-23-C2](./17-phase-2/tickets/AWOP-17-23-C2.md)、[AWOP-17-23-C5](./17-phase-2/tickets/AWOP-17-23-C5.md) | `DONE` |
| [AWOP-17-23-C7 待機と停止を区別し、再試行を一度だけ予約する](./17-phase-2/tickets/AWOP-17-23-C7.md) | awop-workflow | 4 | [AWOP-17-09-C4](./17-phase-2/tickets/AWOP-17-09-C4.md)、[AWOP-17-11-C4](./17-phase-2/tickets/AWOP-17-11-C4.md) | `DONE` |
| [AWOP-17-23-C8 再試行とCLI受領で発行したIDを復旧報告で照合する](./17-phase-2/tickets/AWOP-17-23-C8.md) | awop-protocol | 1 | [AWOP-17-23-C5](./17-phase-2/tickets/AWOP-17-23-C5.md)、[AWOP-17-23-C7](./17-phase-2/tickets/AWOP-17-23-C7.md) | `DONE` |
| [AWOP-17-23-C9 期限切れと再開後の停止を実行ごとに照合する](./17-phase-2/tickets/AWOP-17-23-C9.md) | awop-workflow | 4 | [AWOP-17-23-C7](./17-phase-2/tickets/AWOP-17-23-C7.md)、[AWOP-17-21-C5](./17-phase-2/tickets/AWOP-17-21-C5.md) | `DONE` |
| [AWOP-17-21-C6 再試行で置き換える命令とプロジェクト別の復旧を照合する](./17-phase-2/tickets/AWOP-17-21-C6.md) | awop-workflow | 2 | [AWOP-17-21-C5](./17-phase-2/tickets/AWOP-17-21-C5.md)、[AWOP-17-23-C9](./17-phase-2/tickets/AWOP-17-23-C9.md) | `DONE` |
| [AWOP-17-21-C2 高負荷処理の制限と安全処理の優先](./17-phase-2/tickets/AWOP-17-21-C2.md) | awop-control-plane | 4 | [AWOP-17-21-C1](./17-phase-2/tickets/AWOP-17-21-C1.md)、[AWOP-17-09-C4](./17-phase-2/tickets/AWOP-17-09-C4.md)、[AWOP-17-13-C5](./17-phase-2/tickets/AWOP-17-13-C5.md)、[AWOP-17-21-C5](./17-phase-2/tickets/AWOP-17-21-C5.md)、[AWOP-17-21-C6](./17-phase-2/tickets/AWOP-17-21-C6.md) | `DONE` |
| [AWOP-17-23-C1 Lease失効と再接続時の新しい実行](./17-phase-2/tickets/AWOP-17-23-C1.md) | awop-control-plane | 4 | [AWOP-17-09-C4](./17-phase-2/tickets/AWOP-17-09-C4.md)、[AWOP-17-11-C4](./17-phase-2/tickets/AWOP-17-11-C4.md)、[AWOP-17-23-C5](./17-phase-2/tickets/AWOP-17-23-C5.md)、[AWOP-17-23-C6](./17-phase-2/tickets/AWOP-17-23-C6.md)、[AWOP-17-23-C7](./17-phase-2/tickets/AWOP-17-23-C7.md)、[AWOP-17-23-C9](./17-phase-2/tickets/AWOP-17-23-C9.md) | `DONE` |
| [AWOP-17-23-C10 再開前に再接続したRunnerで作業状態を照合し直す](./17-phase-2/tickets/AWOP-17-23-C10.md) | awop-runner | 2 | [AWOP-17-23-C6](./17-phase-2/tickets/AWOP-17-23-C6.md)、[AWOP-17-23-C8](./17-phase-2/tickets/AWOP-17-23-C8.md) | `DONE` |
| [AWOP-17-23-C11 現接続での再照合を保存し、同じ旧実行からの二重再開を防ぐ](./17-phase-2/tickets/AWOP-17-23-C11.md) | awop-control-plane | 3 | [AWOP-17-23-C1](./17-phase-2/tickets/AWOP-17-23-C1.md)、[AWOP-17-23-C8](./17-phase-2/tickets/AWOP-17-23-C8.md) | `DONE` |

### R2-W11

| 実行単位 | 担当 | 人日 | 先行チケット | 状態 |
| --- | --- | ---: | --- | --- |
| [AWOP-17-14-C7 自動操作と手動操作の前提確認を共通化する](./17-phase-2/tickets/AWOP-17-14-C7.md) | awop-control-plane、awop-runner、awop-protocol | 4 | [AWOP-17-14-C4](./17-phase-2/tickets/AWOP-17-14-C4.md)、[AWOP-17-14-C5](./17-phase-2/tickets/AWOP-17-14-C5.md) | `DONE` |
| [AWOP-17-16-C4 完了後の増分反映と版競合の処理](./17-phase-2/tickets/AWOP-17-16-C4.md) | awop-control-plane、awop-protocol、awop-runner、awop-repository-map、awop-workflow | 4 | [AWOP-17-16-C1](./17-phase-2/tickets/AWOP-17-16-C1.md)、[AWOP-17-16-C2](./17-phase-2/tickets/AWOP-17-16-C2.md)、[AWOP-17-16-C3](./17-phase-2/tickets/AWOP-17-16-C3.md)、[AWOP-17-14-C5](./17-phase-2/tickets/AWOP-17-14-C5.md)、[AWOP-17-15-C3](./17-phase-2/tickets/AWOP-17-15-C3.md)、[AWOP-17-16-C5](./17-phase-2/tickets/AWOP-17-16-C5.md)、[AWOP-17-15-C9](./17-phase-2/tickets/AWOP-17-15-C9.md)、[AWOP-17-16-C6](./17-phase-2/tickets/AWOP-17-16-C6.md) | `DONE` |
| [AWOP-17-19-C5 本体提案への自動集約と手動移動](./17-phase-2/tickets/AWOP-17-19-C5.md) | awop-control-plane | 4 | [AWOP-17-19-C4](./17-phase-2/tickets/AWOP-17-19-C4.md)、[AWOP-17-19-C10](./17-phase-2/tickets/AWOP-17-19-C10.md)、[AWOP-17-19-C12](./17-phase-2/tickets/AWOP-17-19-C12.md) | `DONE` |
| [AWOP-17-20-C5 最新台帳による除外と復元世代の切替](./17-phase-2/tickets/AWOP-17-20-C5.md) | awop-control-plane | 5 | [AWOP-17-20-C3](./17-phase-2/tickets/AWOP-17-20-C3.md)、[AWOP-17-19-C4](./17-phase-2/tickets/AWOP-17-19-C4.md)、[AWOP-17-03-C3](./17-phase-2/tickets/AWOP-17-03-C3.md) | `DONE` |
| [AWOP-17-21-C4 改善後の測定と本番上限の判断](./17-phase-2/tickets/AWOP-17-21-C4.md) | ai-worker-operations-platform | 3 | [AWOP-17-21-C2](./17-phase-2/tickets/AWOP-17-21-C2.md)、[AWOP-17-21-C3](./17-phase-2/tickets/AWOP-17-21-C3.md) | `DONE` |
| [AWOP-17-22-C5 公開前にRunnerと管理画面の5つのAPIを正しいホストから使えるようにする](./17-phase-2/tickets/AWOP-17-22-C5.md) | awop-ops | 2 | [AWOP-17-19-C17](./17-phase-2/tickets/AWOP-17-19-C17.md)、[AWOP-17-19-C4](./17-phase-2/tickets/AWOP-17-19-C4.md)、[AWOP-17-19-C21](./17-phase-2/tickets/AWOP-17-19-C21.md)、[AWOP-17-14-C5](./17-phase-2/tickets/AWOP-17-14-C5.md)、[AWOP-17-23-C11](./17-phase-2/tickets/AWOP-17-23-C11.md) | `DONE` |
| [AWOP-17-23-C3 切断・待機・中止の復旧表示](./17-phase-2/tickets/AWOP-17-23-C3.md) | awop-web、awop-control-plane、awop-protocol | 2 | [AWOP-17-23-C1](./17-phase-2/tickets/AWOP-17-23-C1.md) | `DONE` |
| [AWOP-17-10-C14 条件ごとの評価結果と次の確認事項を受け渡す契約](./17-phase-2/tickets/AWOP-17-10-C14.md) | awop-protocol | 3 | [AWOP-17-10-C7](./17-phase-2/tickets/AWOP-17-10-C7.md)、[AWOP-17-10-C12](./17-phase-2/tickets/AWOP-17-10-C12.md)、[AWOP-17-23-C8](./17-phase-2/tickets/AWOP-17-23-C8.md) | `DONE` |
| [AWOP-17-14-C33 検査を実行した記録と合格結果を再利用した記録を区別する契約](./17-phase-2/tickets/AWOP-17-14-C33.md) | awop-protocol | 3 | [AWOP-17-14-C27](./17-phase-2/tickets/AWOP-17-14-C27.md)、[AWOP-17-14-C28](./17-phase-2/tickets/AWOP-17-14-C28.md) | `DONE` |
| [AWOP-17-14-C37 手動実行するリポジトリと検証版を公開契約で特定する](./17-phase-2/tickets/AWOP-17-14-C37.md) | awop-protocol | 2 | [AWOP-17-14-C7](./17-phase-2/tickets/AWOP-17-14-C7.md) | `DONE` |
| [AWOP-17-14-C38 手動実行の後続段階と再開時に同じリポジトリの検証結果を使う](./17-phase-2/tickets/AWOP-17-14-C38.md) | awop-workflow | 2 | [AWOP-17-14-C7](./17-phase-2/tickets/AWOP-17-14-C7.md) | `DONE` |
| [AWOP-17-14-C42 通常受領の手動実行で検証済みの作業ブランチを確認する](./17-phase-2/tickets/AWOP-17-14-C42.md) | awop-workflow | 2 | [AWOP-17-14-C38](./17-phase-2/tickets/AWOP-17-14-C38.md) | `DONE` |
| [AWOP-17-14-C39 手動開始から統合までリポジトリごとの検証版を照合する](./17-phase-2/tickets/AWOP-17-14-C39.md) | awop-control-plane | 5 | [AWOP-17-14-C37](./17-phase-2/tickets/AWOP-17-14-C37.md)、[AWOP-17-14-C42](./17-phase-2/tickets/AWOP-17-14-C42.md) | `DONE` |
| [AWOP-17-14-C40 受領CLIで検証済みのリポジトリを選んで手動実行する](./17-phase-2/tickets/AWOP-17-14-C40.md) | awop-runner | 2 | [AWOP-17-14-C37](./17-phase-2/tickets/AWOP-17-14-C37.md) | `DONE` |
| [AWOP-17-14-C41 Webで検証版と次の操作を確認し、選んだリポジトリだけを進める](./17-phase-2/tickets/AWOP-17-14-C41.md) | awop-web | 2 | [AWOP-17-14-C37](./17-phase-2/tickets/AWOP-17-14-C37.md) | `DONE` |
| [AWOP-17-22-C6 管理画面で本体改善の一覧・詳細と問い合わせの移動を許可する](./17-phase-2/tickets/AWOP-17-22-C6.md) | awop-ops | 1 | [AWOP-17-22-C5](./17-phase-2/tickets/AWOP-17-22-C5.md)、[AWOP-17-19-C5](./17-phase-2/tickets/AWOP-17-19-C5.md) | `DONE` |

### R2-W12

| 実行単位 | 担当 | 人日 | 先行チケット | 状態 |
| --- | --- | ---: | --- | --- |
| [AWOP-17-19-C9 AWOPの改善の採否とGitHub Issueの作成を確定する](./17-phase-2/tickets/AWOP-17-19-C9.md) | awop-control-plane、awop-ops、awop-web | 5 | [AWOP-17-19-C2](./17-phase-2/tickets/AWOP-17-19-C2.md)、[AWOP-17-19-C5](./17-phase-2/tickets/AWOP-17-19-C5.md)、[AWOP-17-19-C8](./17-phase-2/tickets/AWOP-17-19-C8.md)、[AWOP-17-19-C12](./17-phase-2/tickets/AWOP-17-19-C12.md)、[AWOP-17-19-C15](./17-phase-2/tickets/AWOP-17-19-C15.md) | `DONE` |
| [AWOP-17-20-C6 環境ごとの保存と手動復元の運用設定](./17-phase-2/tickets/AWOP-17-20-C6.md) | awop-ops | 3 | [AWOP-17-20-C3](./17-phase-2/tickets/AWOP-17-20-C3.md)、[AWOP-17-20-C5](./17-phase-2/tickets/AWOP-17-20-C5.md)、[AWOP-17-22-C3](./17-phase-2/tickets/AWOP-17-22-C3.md) | `DONE` |
| [AWOP-17-20-C7 削除前の世代から戻す運用手順](./17-phase-2/tickets/AWOP-17-20-C7.md) | ai-worker-operations-platform | 2 | [AWOP-17-20-C5](./17-phase-2/tickets/AWOP-17-20-C5.md)、[AWOP-17-03-C5](./17-phase-2/tickets/AWOP-17-03-C5.md) | `DONE` |
| [AWOP-17-10-C15 未達と未確認を区別して再計画と待機を決める](./17-phase-2/tickets/AWOP-17-10-C15.md) | awop-workflow | 4 | [AWOP-17-10-C14](./17-phase-2/tickets/AWOP-17-10-C14.md)、[AWOP-17-10-C2](./17-phase-2/tickets/AWOP-17-10-C2.md)、[AWOP-17-23-C9](./17-phase-2/tickets/AWOP-17-23-C9.md) | `DONE` |
| [AWOP-17-10-C16 再開したRunnerで未確認の条件と不足する根拠を復元する](./17-phase-2/tickets/AWOP-17-10-C16.md) | awop-runner | 4 | [AWOP-17-10-C14](./17-phase-2/tickets/AWOP-17-10-C14.md)、[AWOP-17-10-C9](./17-phase-2/tickets/AWOP-17-10-C9.md)、[AWOP-17-10-C11](./17-phase-2/tickets/AWOP-17-10-C11.md)、[AWOP-17-23-C6](./17-phase-2/tickets/AWOP-17-23-C6.md) | `DONE` |
| [AWOP-17-14-C34 修正の影響と検査の入力を照合して再実行する検査を選ぶ](./17-phase-2/tickets/AWOP-17-14-C34.md) | awop-runner | 5 | [AWOP-17-14-C33](./17-phase-2/tickets/AWOP-17-14-C33.md)、[AWOP-17-14-C31](./17-phase-2/tickets/AWOP-17-14-C31.md) | `DONE` |
| [AWOP-17-14-C35 再利用の根拠を検証して今回の変更に対する合格だけを確定する](./17-phase-2/tickets/AWOP-17-14-C35.md) | awop-workflow | 4 | [AWOP-17-14-C33](./17-phase-2/tickets/AWOP-17-14-C33.md)、[AWOP-17-14-C27](./17-phase-2/tickets/AWOP-17-14-C27.md)、[AWOP-17-14-C32](./17-phase-2/tickets/AWOP-17-14-C32.md) | `DONE` |
| [AWOP-17-18-C14 独立した検証の根拠と評価の集計を受け渡す契約](./17-phase-2/tickets/AWOP-17-18-C14.md) | awop-protocol | 3 | [AWOP-17-18-C2](./17-phase-2/tickets/AWOP-17-18-C2.md)、[AWOP-17-10-C14](./17-phase-2/tickets/AWOP-17-10-C14.md)、[AWOP-17-14-C33](./17-phase-2/tickets/AWOP-17-14-C33.md) | `DONE` |

### R2-W13

| 実行単位 | 担当 | 人日 | 先行チケット | 状態 |
| --- | --- | ---: | --- | --- |
| [AWOP-17-10-C17 条件別の判定を保存し、次の命令とTask詳細に引き継ぐ](./17-phase-2/tickets/AWOP-17-10-C17.md) | awop-control-plane | 5 | [AWOP-17-10-C15](./17-phase-2/tickets/AWOP-17-10-C15.md)、[AWOP-17-10-C16](./17-phase-2/tickets/AWOP-17-10-C16.md)、[AWOP-17-10-C3](./17-phase-2/tickets/AWOP-17-10-C3.md)、[AWOP-17-23-C1](./17-phase-2/tickets/AWOP-17-23-C1.md) | `DONE` |
| [AWOP-17-14-C36 検査の再利用元を保存し、手動・自動のGit操作前に照合する](./17-phase-2/tickets/AWOP-17-14-C36.md) | awop-control-plane、awop-runner、awop-workflow | 5 | [AWOP-17-14-C34](./17-phase-2/tickets/AWOP-17-14-C34.md)、[AWOP-17-14-C35](./17-phase-2/tickets/AWOP-17-14-C35.md)、[AWOP-17-14-C7](./17-phase-2/tickets/AWOP-17-14-C7.md) | `DONE` |
| [AWOP-17-18-C15 別に実施した検証で、条件ごとの期待結果と実測値を報告する](./17-phase-2/tickets/AWOP-17-18-C15.md) | awop-runner | 3 | [AWOP-17-18-C14](./17-phase-2/tickets/AWOP-17-18-C14.md)、[AWOP-17-14-C34](./17-phase-2/tickets/AWOP-17-14-C34.md)、[AWOP-17-18-C12](./17-phase-2/tickets/AWOP-17-18-C12.md) | `DONE` |
| [AWOP-17-18-C16 手戻りの有無を問わず評価の見逃しと誤った差し戻しを集計する](./17-phase-2/tickets/AWOP-17-18-C16.md) | awop-workflow | 4 | [AWOP-17-18-C14](./17-phase-2/tickets/AWOP-17-18-C14.md)、[AWOP-17-18-C3](./17-phase-2/tickets/AWOP-17-18-C3.md)、[AWOP-17-10-C15](./17-phase-2/tickets/AWOP-17-10-C15.md)、[AWOP-17-14-C35](./17-phase-2/tickets/AWOP-17-14-C35.md) | `DONE` |

### R2-W14

| 実行単位 | 担当 | 人日 | 先行チケット | 状態 |
| --- | --- | ---: | --- | --- |
| [AWOP-17-24 ドラフトPR作成直後の通信断をStagingで確認する](./17-phase-2/tickets/AWOP-17-24.md) | ai-worker-operations-platform | 2 | [AWOP-17-14](./17-phase-2/tickets/AWOP-17-14.md)、[AWOP-17-22-C4](./17-phase-2/tickets/AWOP-17-22-C4.md)、[AWOP-17-23-C2](./17-phase-2/tickets/AWOP-17-23-C2.md) | `BACKLOG` |
| [AWOP-17-10-C18 Task詳細で未達の条件と未確認の理由を見分けられるようにする](./17-phase-2/tickets/AWOP-17-10-C18.md) | awop-web | 2 | [AWOP-17-10-C17](./17-phase-2/tickets/AWOP-17-10-C17.md)、[AWOP-17-10-C5](./17-phase-2/tickets/AWOP-17-10-C5.md) | `DONE` |
| [AWOP-17-10-C19 Task詳細の再照会に失敗しても元の操作IDで再送する](./17-phase-2/tickets/AWOP-17-10-C19.md) | awop-web | 2 | [AWOP-17-10-C18](./17-phase-2/tickets/AWOP-17-10-C18.md) | `DONE` |
| [AWOP-17-10-C20 修正依頼の送信中にTask詳細を再読み込みしても元の操作を保つ](./17-phase-2/tickets/AWOP-17-10-C20.md) | awop-web | 2 | [AWOP-17-10-C19](./17-phase-2/tickets/AWOP-17-10-C19.md) | `DONE` |
| [AWOP-17-18-C17 独立した根拠の履歴を保存し、改善解析の照会時に集計する](./17-phase-2/tickets/AWOP-17-18-C17.md) | awop-control-plane | 5 | [AWOP-17-18-C15](./17-phase-2/tickets/AWOP-17-18-C15.md)、[AWOP-17-18-C16](./17-phase-2/tickets/AWOP-17-18-C16.md)、[AWOP-17-18-C4](./17-phase-2/tickets/AWOP-17-18-C4.md)、[AWOP-17-10-C17](./17-phase-2/tickets/AWOP-17-10-C17.md)、[AWOP-17-14-C36](./17-phase-2/tickets/AWOP-17-14-C36.md) | `DONE` |

### R2-W15

| 実行単位 | 担当 | 人日 | 先行チケット | 状態 |
| --- | --- | ---: | --- | --- |
| [AWOP-17-18-C18 改善解析の結果に評価の見逃しと確認できた件数を表示する](./17-phase-2/tickets/AWOP-17-18-C18.md) | awop-web | 2 | [AWOP-17-18-C17](./17-phase-2/tickets/AWOP-17-18-C17.md)、[AWOP-17-18-C8](./17-phase-2/tickets/AWOP-17-18-C8.md) | `DONE` |

### R2-W16

| 実行単位 | 担当 | 人日 | 先行チケット | 状態 |
| --- | --- | ---: | --- | --- |
| [AWOP-17-25-C1 対象機能と候補の固定](./17-phase-2/tickets/AWOP-17-25-C1.md) | ai-worker-operations-platform | 3 | [依存欄の23件](./17-phase-2/tickets/AWOP-17-25-C1.md) | `BACKLOG` |

### R2-W17

| 実行単位 | 担当 | 人日 | 先行チケット | 状態 |
| --- | --- | ---: | --- | --- |
| [AWOP-17-25-C2 依頼から受領・判断・統合までの通し確認](./17-phase-2/tickets/AWOP-17-25-C2.md) | ai-worker-operations-platform | 4 | [AWOP-17-25-C1](./17-phase-2/tickets/AWOP-17-25-C1.md)、[AWOP-17-13-C3](./17-phase-2/tickets/AWOP-17-13-C3.md) | `BACKLOG` |
| [AWOP-17-25-C3 利用者の境界・改善・構成マップと共通安全確認](./17-phase-2/tickets/AWOP-17-25-C3.md) | ai-worker-operations-platform | 4 | [AWOP-17-25-C1](./17-phase-2/tickets/AWOP-17-25-C1.md) | `BACKLOG` |
| [AWOP-17-25-C5 Stagingの実S3から削除前の世代を隔離復元する](./17-phase-2/tickets/AWOP-17-25-C5.md) | ai-worker-operations-platform | 3 | [AWOP-17-25-C1](./17-phase-2/tickets/AWOP-17-25-C1.md) | `BACKLOG` |
| [AWOP-17-25-C6 配布物と運用上の公開条件の照合](./17-phase-2/tickets/AWOP-17-25-C6.md) | ai-worker-operations-platform | 3 | [AWOP-17-25-C1](./17-phase-2/tickets/AWOP-17-25-C1.md) | `BACKLOG` |

### R2-W18

| 実行単位 | 担当 | 人日 | 先行チケット | 状態 |
| --- | --- | ---: | --- | --- |
| [AWOP-17-25-C7 公開可否と保留理由を記録する](./17-phase-2/tickets/AWOP-17-25-C7.md) | ai-worker-operations-platform | 2 | [AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md)、[AWOP-17-25-C3](./17-phase-2/tickets/AWOP-17-25-C3.md)、[AWOP-17-25-C4](./17-phase-2/tickets/AWOP-17-25-C4.md)、[AWOP-17-25-C5](./17-phase-2/tickets/AWOP-17-25-C5.md)、[AWOP-17-25-C6](./17-phase-2/tickets/AWOP-17-25-C6.md) | `BACKLOG` |

## 既存機能の決定事項

既存機能に変更が及ぶときは、[決定管理簿](./13-decisions/open-decisions.md)で承認状況と影響範囲を確認します。下表は承認を確認する時点を定めた既存チケットの索引です。第2フェーズの先行チケットは上の実行単位別の表で確認します。

| 決定 | 管理簿の「期限 / Gate」に対応するチケット |
| --- | --- |
| B-01 [サービス名とドメイン](./13-decisions/open-decisions.md#b-01) | AWOP-09-04、AWOP-10-01 |
| B-02 [Capabilityの廃止](./13-decisions/open-decisions.md#b-02) | AWOP-13-14 |
| B-03 [キャンセル後の処理](./13-decisions/open-decisions.md#b-03) | AWOP-05-09、AWOP-07-11、AWOP-09-03、AWOP-12-05 |
| B-04 [Artifactの保管と暗号化](./13-decisions/open-decisions.md#b-04) | AWOP-09-08、AWOP-09-10、AWOP-10-03、AWOP-10-08 |
| B-05 [Git操作の自動化の初期値](./13-decisions/open-decisions.md#b-05) | AWOP-04-09、AWOP-04-10、AWOP-09-04 |
| B-06 [Runnerの配布と署名](./13-decisions/open-decisions.md#b-06) | AWOP-05-03-D0、AWOP-05-03-D3、AWOP-05-10 |
| B-07 [VPS、ドメイン、バックアップ先](./13-decisions/open-decisions.md#b-07) | AWOP-10-01、AWOP-10-03、AWOP-10-08 |
| B-08 [Heartbeatと停止猶予](./13-decisions/open-decisions.md#b-08) | AWOP-05-10、AWOP-12-05 |
| B-09 [処理上限と負荷の実測](./13-decisions/open-decisions.md#b-09) | AWOP-10-08-C0、AWOP-10-08-C1 |

[第1フェーズの決定Gate](./phase-1/EXECUTION_ORDER.md#決定gate)でB-07に併記した AWOP-09-08 と AWOP-09-10 は、管理簿の「影響チケット」に含まれます。B-09の本番上限は [17-21-C4](./17-phase-2/tickets/AWOP-17-21-C4.md) と [17-25-C6](./17-phase-2/tickets/AWOP-17-25-C6.md) で確認します。
