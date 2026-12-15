# 第2フェーズの受け入れ条件とチケット

[チケット一覧](./PHASE_2.md) ｜ [着手順](./EXECUTION_ORDER.md) ｜ [第2リリースの要件ID](./13-decisions/TRACEABILITY.md#第2リリースの要件id)

[機能別の節から探す](#第2リリース要件書から探す) ｜ [共通条件](#共通の安全確認と公開条件)

## ACから探す

第2リリースの[受け入れシナリオ](../requirements/12-acceptance-scenarios.md)から、担当する親または単独チケットと、公開候補で確認するチケットをたどる表です。実装・検証の結果は各チケットと[検証記録](./17-phase-2/README.md#検証記録)で確認します。

AC番号と要件IDはそれぞれ本文から参照します。たとえばAC-23の要件IDは `REQ-12-20-24` です。同じIDの第1リリースの合否は使いません。

| AC | 第2リリースの要件ID | 確認する結果 | 担当 | 候補の確認 |
| --- | --- | --- | --- | --- |
| [AC-01](../requirements/12-acceptance-scenarios.md#ac-01-requestの非公開と公開) | `REQ-12-20-01` | 本人の下書き、承認後の公開範囲、非公開の会話 | [AWOP-17-04](./17-phase-2/tickets/AWOP-17-04.md)、[AWOP-17-18](./17-phase-2/tickets/AWOP-17-18.md) | [AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md) |
| [AC-02](../requirements/12-acceptance-scenarios.md#ac-02-requestからdoneまで) | `REQ-12-20-02` | 依頼、計画、受領、検証、変更の有無に応じた完了 | [AWOP-17-05](./17-phase-2/tickets/AWOP-17-05.md)、[AWOP-17-10](./17-phase-2/tickets/AWOP-17-10.md)、[AWOP-17-14](./17-phase-2/tickets/AWOP-17-14.md) | [AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md) |
| [AC-03](../requirements/12-acceptance-scenarios.md#ac-03-二重受領の防止) | `REQ-12-20-03` | 競合する受領と再送でも割当・予約・実行は一組 | [AWOP-17-09](./17-phase-2/tickets/AWOP-17-09.md)、[AWOP-17-09-C7](./17-phase-2/tickets/AWOP-17-09-C7.md) | [AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md) |
| [AC-04](../requirements/12-acceptance-scenarios.md#ac-04-仕様競合) | `REQ-12-20-04` | 仕様の競合を識別し、判断と再承認まで依存作業を止める | [AWOP-17-05](./17-phase-2/tickets/AWOP-17-05.md)、[AWOP-17-11](./17-phase-2/tickets/AWOP-17-11.md) | [AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md) |
| [AC-05](../requirements/12-acceptance-scenarios.md#ac-05-apiの協調変更) | `REQ-12-20-05` | 別リポジトリが使うAPIの協調変更と契約順 | [AWOP-17-05](./17-phase-2/tickets/AWOP-17-05.md) | [AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md) |
| [AC-06](../requirements/12-acceptance-scenarios.md#ac-06-taskの明示担当と受領権限) | `REQ-12-20-06` | 他者割当、自己割当と受領、本人・実行先の再確認 | [AWOP-17-09](./17-phase-2/tickets/AWOP-17-09.md)、[AWOP-17-09-C7](./17-phase-2/tickets/AWOP-17-09-C7.md) | [AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md) |
| [AC-07](../requirements/12-acceptance-scenarios.md#ac-07-依存待ちと別task) | `REQ-12-20-07` | 待機中の作業状態を保ち、独立したTaskを進める | [AWOP-17-09](./17-phase-2/tickets/AWOP-17-09.md)、[AWOP-17-11](./17-phase-2/tickets/AWOP-17-11.md) | [AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md) |
| [AC-08](../requirements/12-acceptance-scenarios.md#ac-08-runner切断) | `REQ-12-20-08` | オフライン表示と安全停止の時刻、同一Runnerでの再開 | [AWOP-17-08](./17-phase-2/tickets/AWOP-17-08.md)、[AWOP-17-23](./17-phase-2/tickets/AWOP-17-23.md) | [AWOP-17-25-C4](./17-phase-2/tickets/AWOP-17-25-C4.md) |
| [AC-09](../requirements/12-acceptance-scenarios.md#ac-09-baseline-map) | `REQ-12-20-09` | 登録時の初回予約、読み取り、下書きと確定版 | [AWOP-17-15](./17-phase-2/tickets/AWOP-17-15.md) | [AWOP-17-25-C3](./17-phase-2/tickets/AWOP-17-25-C3.md) |
| [AC-10](../requirements/12-acceptance-scenarios.md#ac-10-private-repository) | `REQ-12-20-10` | 非公開のソース・ローカル認証を保護し、権限を分離 | [AWOP-17-02](./17-phase-2/tickets/AWOP-17-02.md)、[AWOP-17-15](./17-phase-2/tickets/AWOP-17-15.md) | [AWOP-17-25-C3](./17-phase-2/tickets/AWOP-17-25-C3.md) |
| [AC-11](../requirements/12-acceptance-scenarios.md#ac-11-human-gateのエスカレーション) | `REQ-12-20-11` | 追加範囲と承認者、判断待ちの解除 | [AWOP-17-11](./17-phase-2/tickets/AWOP-17-11.md) | [AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md) |
| [AC-12](../requirements/12-acceptance-scenarios.md#ac-12-構成マップの増分更新) | `REQ-12-20-12` | 改名は根拠一致時のみ同じID。不明なら現行版を維持 | [AWOP-17-14](./17-phase-2/tickets/AWOP-17-14.md)、[AWOP-17-16](./17-phase-2/tickets/AWOP-17-16.md) | [AWOP-17-25-C3](./17-phase-2/tickets/AWOP-17-25-C3.md) |
| [AC-13](../requirements/12-acceptance-scenarios.md#ac-13-finalizer) | `REQ-12-20-13` | 自動化の初期値、手動・自動の前提、順序と停止 | [AWOP-17-14](./17-phase-2/tickets/AWOP-17-14.md)、[AWOP-17-24](./17-phase-2/tickets/AWOP-17-24.md) | [AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md) |
| [AC-14](../requirements/12-acceptance-scenarios.md#ac-14-remote基準branchとdone) | `REQ-12-20-14` | 基準ブランチへの統合根拠を照合し、マップ更新を待たず完了 | [AWOP-17-14](./17-phase-2/tickets/AWOP-17-14.md)、[AWOP-17-16](./17-phase-2/tickets/AWOP-17-16.md) | [AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md) |
| [AC-15](../requirements/12-acceptance-scenarios.md#ac-15-conflict-engineの判定境界) | `REQ-12-20-15` | 読取り、書込み、意味上の競合、版変更と再判定 | [AWOP-17-05](./17-phase-2/tickets/AWOP-17-05.md)、[AWOP-17-09](./17-phase-2/tickets/AWOP-17-09.md)、[AWOP-17-16](./17-phase-2/tickets/AWOP-17-16.md) | [AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md) |
| [AC-16](../requirements/12-acceptance-scenarios.md#ac-16-explore-taskの正常終了) | `REQ-12-20-16` | 探索の受理、同じ実装IDへの反映、中止後の再調査 | [AWOP-17-05](./17-phase-2/tickets/AWOP-17-05.md) | [AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md) |
| [AC-17](../requirements/12-acceptance-scenarios.md#ac-17-backup復元後の旧実行拒否) | `REQ-12-20-17` | 削除台帳、旧世代の失効、再認証と隔離復元 | [AWOP-17-20](./17-phase-2/tickets/AWOP-17-20.md) | [AWOP-17-25-C5](./17-phase-2/tickets/AWOP-17-25-C5.md)、[AWOP-17-25-C6](./17-phase-2/tickets/AWOP-17-25-C6.md) |
| [AC-18](../requirements/12-acceptance-scenarios.md#ac-18-cancel-review) | `REQ-12-20-18` | 中止時の残存変更と未確認の操作、再開の禁止 | [AWOP-17-14](./17-phase-2/tickets/AWOP-17-14.md)、[AWOP-17-23](./17-phase-2/tickets/AWOP-17-23.md) | [AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md)、[AWOP-17-25-C4](./17-phase-2/tickets/AWOP-17-25-C4.md) |
| [AC-19](../requirements/12-acceptance-scenarios.md#ac-19-supervisorの実行先) | `REQ-12-20-19` | 承認前は依頼者、受領後は担当者のRunnerで処理 | [AWOP-17-04](./17-phase-2/tickets/AWOP-17-04.md)、[AWOP-17-05](./17-phase-2/tickets/AWOP-17-05.md)、[AWOP-17-13](./17-phase-2/tickets/AWOP-17-13.md)、[AWOP-17-18](./17-phase-2/tickets/AWOP-17-18.md) | [AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md) |
| [AC-20](../requirements/12-acceptance-scenarios.md#ac-20-メール招待) | `REQ-12-20-20` | 招待の有効期限と確認コード、受諾時点の発行権限 | [AWOP-17-02](./17-phase-2/tickets/AWOP-17-02.md) | [AWOP-17-25-C3](./17-phase-2/tickets/AWOP-17-25-C3.md) |
| [AC-21](../requirements/12-acceptance-scenarios.md#ac-21-外部送信とsecret検査) | `REQ-12-20-21` | 外部送信の境界、秘密情報の隔離と未検査結果の拒否 | [AWOP-17-08](./17-phase-2/tickets/AWOP-17-08.md)、[AWOP-17-13](./17-phase-2/tickets/AWOP-17-13.md)、[AWOP-17-15](./17-phase-2/tickets/AWOP-17-15.md)、[AWOP-17-18](./17-phase-2/tickets/AWOP-17-18.md)、[AWOP-17-19](./17-phase-2/tickets/AWOP-17-19.md) | [AWOP-17-25-C3](./17-phase-2/tickets/AWOP-17-25-C3.md) |
| [AC-22](../requirements/12-acceptance-scenarios.md#ac-22-human-gateの差し戻し) | `REQ-12-20-22` | 不足情報と差し戻し後の再判断、未解決のまま進めないこと | [AWOP-17-11](./17-phase-2/tickets/AWOP-17-11.md) | [AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md) |
| [AC-23](../requirements/12-acceptance-scenarios.md#ac-23-project-repository所有と公平な負荷境界) | `REQ-12-20-24` | 同じリポジトリの重複登録防止、上限と公平な処理 | [AWOP-17-02](./17-phase-2/tickets/AWOP-17-02.md)、[AWOP-17-21](./17-phase-2/tickets/AWOP-17-21.md) | [AWOP-17-25-C3](./17-phase-2/tickets/AWOP-17-25-C3.md)、[AWOP-17-25-C6](./17-phase-2/tickets/AWOP-17-25-C6.md) |
| [AC-24](../requirements/12-acceptance-scenarios.md#ac-24-markdownからの依頼作成) | `REQ-12-20-25` | 両入口での選択・訂正・承認、未選択候補の30日期限 | [AWOP-17-04](./17-phase-2/tickets/AWOP-17-04.md) | [AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md) |
| [AC-25](../requirements/12-acceptance-scenarios.md#ac-25-候補の順序と実行先) | `REQ-12-20-26` | 優先度、後続待ちとFIFO、明示的な受領と指定ID | [AWOP-17-06](./17-phase-2/tickets/AWOP-17-06.md)、[AWOP-17-08](./17-phase-2/tickets/AWOP-17-08.md)、[AWOP-17-09](./17-phase-2/tickets/AWOP-17-09.md)、[AWOP-17-09-C7](./17-phase-2/tickets/AWOP-17-09-C7.md) | [AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md) |
| [AC-26](../requirements/12-acceptance-scenarios.md#ac-26-自動修正と担当者の再指示) | `REQ-12-20-27` | 初回と修正3回、本人の再指示と次の3回 | [AWOP-17-10](./17-phase-2/tickets/AWOP-17-10.md)、[AWOP-17-10-C6](./17-phase-2/tickets/AWOP-17-10-C6.md)、[AWOP-17-12](./17-phase-2/tickets/AWOP-17-12.md) | [AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md) |
| [AC-27](../requirements/12-acceptance-scenarios.md#ac-27-専門性と実行権限) | `REQ-12-20-28` | 2種類のCLI、3工程、通常と6分野の計42通り、併用と選択理由の記録 | [AWOP-17-13](./17-phase-2/tickets/AWOP-17-13.md) | [AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md) |
| [AC-28](../requirements/12-acceptance-scenarios.md#ac-28-範囲追加と契約変更) | `REQ-12-20-29` | 追加範囲のみの保留、契約外の全停止、再開の一意性 | [AWOP-17-11](./17-phase-2/tickets/AWOP-17-11.md)、[AWOP-17-12](./17-phase-2/tickets/AWOP-17-12.md) | [AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md) |
| [AC-29](../requirements/12-acceptance-scenarios.md#ac-29-担当者への通知と既読) | `REQ-12-20-30` | 受領者だけへの通知、遅い既読と新着、端末間同期 | [AWOP-17-12](./17-phase-2/tickets/AWOP-17-12.md) | [AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md) |
| [AC-30](../requirements/12-acceptance-scenarios.md#ac-30-runnerの導入と更新) | `REQ-12-20-31` | Mac更新、Linux CLIの起動・接続、個人導入・チーム組込み、改名、再起動と置き換え | [AWOP-17-06](./17-phase-2/tickets/AWOP-17-06.md)、[AWOP-17-07](./17-phase-2/tickets/AWOP-17-07.md)、[AWOP-17-08](./17-phase-2/tickets/AWOP-17-08.md) | [AWOP-17-25-C3](./17-phase-2/tickets/AWOP-17-25-C3.md)、[AWOP-17-25-C6](./17-phase-2/tickets/AWOP-17-25-C6.md) |
| [AC-31](../requirements/12-acceptance-scenarios.md#ac-31-github-appと本人の権限) | `REQ-12-20-32` | Appと本人の権限、数値ID、失効・回復時の連携 | [AWOP-17-02](./17-phase-2/tickets/AWOP-17-02.md) | [AWOP-17-25-C3](./17-phase-2/tickets/AWOP-17-25-C3.md) |
| [AC-32](../requirements/12-acceptance-scenarios.md#ac-32-改善解析と提案の採用) | `REQ-12-20-33` | 手戻り解析、出典集約、同時採用、確認方法の契約への引き継ぎと実結果、改善後の再発 | [AWOP-17-18](./17-phase-2/tickets/AWOP-17-18.md)、[AWOP-17-18-C10](./17-phase-2/tickets/AWOP-17-18-C10.md) | [AWOP-17-25-C3](./17-phase-2/tickets/AWOP-17-25-C3.md) |
| [AC-33](../requirements/12-acceptance-scenarios.md#ac-33-報告の取消しと受付) | `REQ-12-20-34` | 本文固定、取消しと収集、閲覧監査、本体提案への紐付け、現管理者のRunnerによる確認方法の提案と採用 | [AWOP-17-19](./17-phase-2/tickets/AWOP-17-19.md) | [AWOP-17-25-C3](./17-phase-2/tickets/AWOP-17-25-C3.md) |
| [AC-34](../requirements/12-acceptance-scenarios.md#ac-34-構成マップの再解析と閲覧) | `REQ-12-20-35` | 初回・一括再解析、履歴、ファイルリンク、グラフと未解決参照 | [AWOP-17-15](./17-phase-2/tickets/AWOP-17-15.md)、[AWOP-17-17](./17-phase-2/tickets/AWOP-17-17.md) | [AWOP-17-25-C3](./17-phase-2/tickets/AWOP-17-25-C3.md) |
| [AC-35](../requirements/12-acceptance-scenarios.md#ac-35-削除保留とバックアップ) | `REQ-12-20-36` | 削除保留、環境別バックアップ、失敗時の通知と復元対象 | [AWOP-17-03](./17-phase-2/tickets/AWOP-17-03.md)、[AWOP-17-03-C6](./17-phase-2/tickets/AWOP-17-03-C6.md)、[AWOP-17-19](./17-phase-2/tickets/AWOP-17-19.md)、[AWOP-17-20](./17-phase-2/tickets/AWOP-17-20.md) | [AWOP-17-25-C3](./17-phase-2/tickets/AWOP-17-25-C3.md)、[AWOP-17-25-C5](./17-phase-2/tickets/AWOP-17-25-C5.md)、[AWOP-17-25-C6](./17-phase-2/tickets/AWOP-17-25-C6.md) |
| [AC-36](../requirements/12-acceptance-scenarios.md#ac-36-配布とセッションの失効) | `REQ-12-20-37` | SEC-01〜04、Stagingの認証、ログアウト失効 | [AWOP-17-02](./17-phase-2/tickets/AWOP-17-02.md)、[AWOP-17-07](./17-phase-2/tickets/AWOP-17-07.md)、[AWOP-17-08](./17-phase-2/tickets/AWOP-17-08.md)、[AWOP-17-22](./17-phase-2/tickets/AWOP-17-22.md) | [AWOP-17-25-C6](./17-phase-2/tickets/AWOP-17-25-C6.md) |
| [AC-37](../requirements/12-acceptance-scenarios.md#ac-37-git操作の再送と監査) | `REQ-12-20-38` | 本人のGit操作、PR結果の再送、監査と保存結果不明 | [AWOP-17-01](./17-phase-2/tickets/AWOP-17-01.md)、[AWOP-17-01-C6](./17-phase-2/tickets/AWOP-17-01-C6.md)、[AWOP-17-09](./17-phase-2/tickets/AWOP-17-09.md)、[AWOP-17-14](./17-phase-2/tickets/AWOP-17-14.md)、[AWOP-17-24](./17-phase-2/tickets/AWOP-17-24.md) | [AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md) |
| [AC-38](../requirements/12-acceptance-scenarios.md#ac-38-解析の集中とproject間の公平性) | `REQ-12-20-39` | 混雑時の別Projectの進行、安全処理、大規模グラフの実測 | [AWOP-17-21](./17-phase-2/tickets/AWOP-17-21.md) | [AWOP-17-25-C3](./17-phase-2/tickets/AWOP-17-25-C3.md)、[AWOP-17-25-C6](./17-phase-2/tickets/AWOP-17-25-C6.md) |

## 共通の安全確認と公開条件

- [20.1 共通の安全確認](../requirements/12-acceptance-scenarios.md#201-共通の安全確認)は[AWOP-17-25-C3](./17-phase-2/tickets/AWOP-17-25-C3.md)で全項目を照合します。実行・統合は[AWOP-17-25-C2](./17-phase-2/tickets/AWOP-17-25-C2.md)、配布・運用は[AWOP-17-25-C6](./17-phase-2/tickets/AWOP-17-25-C6.md)の結果も参照します。
- [19.2 通信断](../requirements/11-release-plan.md#192-stagingでの通信断と復旧)と[19.3 S3復元](../requirements/11-release-plan.md#193-s3からの復元)は同じ候補で確認します。対象と環境を[AWOP-17-25-C1](./17-phase-2/tickets/AWOP-17-25-C1.md)で固定し、[AWOP-17-25-C7](./17-phase-2/tickets/AWOP-17-25-C7.md)で公開可否を記録します。
- [19.4 提供目標](../requirements/11-release-plan.md#194-提供目標と検証の範囲)は、AC-27の専門分野、AC-34の言語別の達成状況、AC-37のPR直後のStaging試験をそれぞれ分けます。実運用への公開や外部サービスへの操作をこの表で許可することはありません。

## 第2リリース要件書から探す

[第2リリースの要件](../requirements/17-second-release.md)の各節から、担当するチケットをたどれます。関連する試験と判定基準は[AC別の表](#acから探す)で確認します。

| 要件書の節 | 主なチケット |
| --- | --- |
| [Markdownからの依頼作成](../requirements/17-second-release.md#markdownからの依頼作成) | [AWOP-17-04](./17-phase-2/tickets/AWOP-17-04.md) |
| [承認後の初期計画](../requirements/17-second-release.md#承認後の初期計画) | [AWOP-17-05](./17-phase-2/tickets/AWOP-17-05.md) |
| [調査チケットを作る条件](../requirements/17-second-release.md#調査チケットを作る条件) | [AWOP-17-05-C2](./17-phase-2/tickets/AWOP-17-05-C2.md)、[AWOP-17-05-C3](./17-phase-2/tickets/AWOP-17-05-C3.md) |
| [追加調査が必要な場合](../requirements/17-second-release.md#追加調査が必要な場合) | [AWOP-17-05-C3](./17-phase-2/tickets/AWOP-17-05-C3.md)、[AWOP-17-05-C4](./17-phase-2/tickets/AWOP-17-05-C4.md)、[AWOP-17-09-C3](./17-phase-2/tickets/AWOP-17-09-C3.md) |
| [次に着手するチケットの提案](../requirements/17-second-release.md#次に着手するチケットの提案) | [AWOP-17-09](./17-phase-2/tickets/AWOP-17-09.md) |
| [チケット同士のつながり](../requirements/17-second-release.md#チケット同士のつながり) | [AWOP-17-05-C5](./17-phase-2/tickets/AWOP-17-05-C5.md) |
| [受領したTask内で開発を継続する](../requirements/17-second-release.md#受領したtask内で開発を継続する) | [AWOP-17-10](./17-phase-2/tickets/AWOP-17-10.md)、[AWOP-17-14](./17-phase-2/tickets/AWOP-17-14.md) |
| [追加修正のコメントと承認](../requirements/17-second-release.md#追加修正のコメントと承認) | [AWOP-17-11-C2](./17-phase-2/tickets/AWOP-17-11-C2.md)、[AWOP-17-11-C5](./17-phase-2/tickets/AWOP-17-11-C5.md) |
| [追加修正の承認依頼と再承認の通知](../requirements/17-second-release.md#追加修正の承認依頼と再承認の通知) | [AWOP-17-12](./17-phase-2/tickets/AWOP-17-12.md)、[AWOP-17-12-C4](./17-phase-2/tickets/AWOP-17-12-C4.md) |
| [契約内で変更対象を追加する場合](../requirements/17-second-release.md#契約内で変更対象を追加する場合) | [AWOP-17-11-C2](./17-phase-2/tickets/AWOP-17-11-C2.md)、[AWOP-17-11-C4](./17-phase-2/tickets/AWOP-17-11-C4.md) |
| [仕様の再承認が必要な場合](../requirements/17-second-release.md#仕様の再承認が必要な場合) | [AWOP-17-11-C3](./17-phase-2/tickets/AWOP-17-11-C3.md)、[AWOP-17-11-C6](./17-phase-2/tickets/AWOP-17-11-C6.md) |
| [仕様の再承認後の再開](../requirements/17-second-release.md#仕様の再承認後の再開) | [AWOP-17-11-C3](./17-phase-2/tickets/AWOP-17-11-C3.md)、[AWOP-17-11-C4](./17-phase-2/tickets/AWOP-17-11-C4.md)、[AWOP-17-11-C5](./17-phase-2/tickets/AWOP-17-11-C5.md) |
| [Stagingで確認する一般Taskの復旧](../requirements/17-second-release.md#stagingで確認する一般taskの復旧) | [AWOP-17-23](./17-phase-2/tickets/AWOP-17-23.md)、[AWOP-17-25-C4](./17-phase-2/tickets/AWOP-17-25-C4.md)、[AWOP-17-23-C4](./17-phase-2/tickets/AWOP-17-23-C4.md) |
| [既存のAI工程に専門性を付与する](../requirements/17-second-release.md#既存のai工程に専門性を付与する) | [AWOP-17-13](./17-phase-2/tickets/AWOP-17-13.md) |
| [長期目標の担当と専門分野](../requirements/17-second-release.md#長期目標の担当と専門分野) | 将来の全分野は対象外。今回の専門性は [AWOP-17-13](./17-phase-2/tickets/AWOP-17-13.md) で扱う。 |
| [ハーネスの自己改善](../requirements/17-second-release.md#ハーネスの自己改善) | [AWOP-17-18](./17-phase-2/tickets/AWOP-17-18.md)、[AWOP-17-19](./17-phase-2/tickets/AWOP-17-19.md) |
| [手動の改善解析](../requirements/17-second-release.md#手動の改善解析) | [AWOP-17-18-C4](./17-phase-2/tickets/AWOP-17-18-C4.md)、[AWOP-17-18-C5](./17-phase-2/tickets/AWOP-17-18-C5.md)、[AWOP-17-18-C8](./17-phase-2/tickets/AWOP-17-18-C8.md) |
| [AWOPに報告](../requirements/17-second-release.md#awopに報告) | [AWOP-17-19-C3](./17-phase-2/tickets/AWOP-17-19-C3.md)、[AWOP-17-19-C7](./17-phase-2/tickets/AWOP-17-19-C7.md) |
| [お問い合わせの閲覧](../requirements/17-second-release.md#お問い合わせの閲覧) | [AWOP-17-19-C4](./17-phase-2/tickets/AWOP-17-19-C4.md)、[AWOP-17-19-C8](./17-phase-2/tickets/AWOP-17-19-C8.md) |
| [お問い合わせから改善提案を作る手順](../requirements/17-second-release.md#お問い合わせから改善提案を作る手順) | [AWOP-17-19-C5](./17-phase-2/tickets/AWOP-17-19-C5.md)、[AWOP-17-19-C6](./17-phase-2/tickets/AWOP-17-19-C6.md)、[AWOP-17-19-C8](./17-phase-2/tickets/AWOP-17-19-C8.md)、[AWOP-17-19-C9](./17-phase-2/tickets/AWOP-17-19-C9.md) |
| [「AIからの提案」ページ](../requirements/17-second-release.md#aiからの提案ページ) | [AWOP-17-18-C7](./17-phase-2/tickets/AWOP-17-18-C7.md)、[AWOP-17-18-C8](./17-phase-2/tickets/AWOP-17-18-C8.md)、[AWOP-17-18-C9](./17-phase-2/tickets/AWOP-17-18-C9.md) |
| [発生した問題と改善提案の記録](../requirements/17-second-release.md#発生した問題と改善提案の記録) | [AWOP-17-18-C5](./17-phase-2/tickets/AWOP-17-18-C5.md)、[AWOP-17-18-C6](./17-phase-2/tickets/AWOP-17-18-C6.md)、[AWOP-17-18-C7](./17-phase-2/tickets/AWOP-17-18-C7.md)、[AWOP-17-18-C9](./17-phase-2/tickets/AWOP-17-18-C9.md)、[AWOP-17-19-C5](./17-phase-2/tickets/AWOP-17-19-C5.md) |
| [Runnerの登録と表示名](../requirements/17-second-release.md#runnerの登録と表示名) | [AWOP-17-06](./17-phase-2/tickets/AWOP-17-06.md)、[AWOP-17-06-C6](./17-phase-2/tickets/AWOP-17-06-C6.md) |
| [Mac版Runnerアプリの更新](../requirements/17-second-release.md#mac版runnerアプリの更新) | [AWOP-17-07](./17-phase-2/tickets/AWOP-17-07.md)、[AWOP-17-07-C4](./17-phase-2/tickets/AWOP-17-07-C4.md)、[AWOP-17-07-C5](./17-phase-2/tickets/AWOP-17-07-C5.md) |
| [devコンテナ内のRunner](../requirements/17-second-release.md#devコンテナ内のrunner) | [AWOP-17-08](./17-phase-2/tickets/AWOP-17-08.md)、[AWOP-17-08-C8](./17-phase-2/tickets/AWOP-17-08-C8.md)、[AWOP-17-08-C9](./17-phase-2/tickets/AWOP-17-08-C9.md)、[AWOP-17-08-C7](./17-phase-2/tickets/AWOP-17-08-C7.md) |
| [登録済みのdevコンテナを起動するとき](../requirements/17-second-release.md#登録済みのdevコンテナを起動するとき) | [AWOP-17-08-C5](./17-phase-2/tickets/AWOP-17-08-C5.md)、[AWOP-17-08-C7](./17-phase-2/tickets/AWOP-17-08-C7.md) |
| [devコンテナの再起動・作り直し・更新とRunner登録](../requirements/17-second-release.md#devコンテナの再起動作り直し更新とrunner登録) | [AWOP-17-06-C3](./17-phase-2/tickets/AWOP-17-06-C3.md)、[AWOP-17-08-C4](./17-phase-2/tickets/AWOP-17-08-C4.md)、[AWOP-17-08-C5](./17-phase-2/tickets/AWOP-17-08-C5.md) |
| [devコンテナ版Runnerのアンインストール](../requirements/17-second-release.md#devコンテナ版runnerのアンインストール) | [AWOP-17-06-C3](./17-phase-2/tickets/AWOP-17-06-C3.md)、[AWOP-17-08-C5](./17-phase-2/tickets/AWOP-17-08-C5.md) |
| [Runnerの実行制限と登録情報の保護](../requirements/17-second-release.md#runnerの実行制限と登録情報の保護) | [AWOP-17-08-C1](./17-phase-2/tickets/AWOP-17-08-C1.md)、[AWOP-17-08-C3](./17-phase-2/tickets/AWOP-17-08-C3.md)、[AWOP-17-08-C10](./17-phase-2/tickets/AWOP-17-08-C10.md)、[AWOP-17-13-C3](./17-phase-2/tickets/AWOP-17-13-C3.md)、[AWOP-17-08-C7](./17-phase-2/tickets/AWOP-17-08-C7.md) |
| [WebでTaskの実行先を選ぶ](../requirements/17-second-release.md#webでtaskの実行先を選ぶ) | [AWOP-17-09-C1](./17-phase-2/tickets/AWOP-17-09-C1.md)、[AWOP-17-09-C4](./17-phase-2/tickets/AWOP-17-09-C4.md)、[AWOP-17-09-C5](./17-phase-2/tickets/AWOP-17-09-C5.md) |
| [GitHub認証と非公開リポジトリの連携](../requirements/17-second-release.md#github認証と非公開リポジトリの連携) | [AWOP-17-02](./17-phase-2/tickets/AWOP-17-02.md) |
| [ログイン中の認証と有効期限](../requirements/17-second-release.md#ログイン中の認証と有効期限) | [AWOP-17-02-C3](./17-phase-2/tickets/AWOP-17-02-C3.md)、[AWOP-17-02-C5](./17-phase-2/tickets/AWOP-17-02-C5.md) |
| [リポジトリの連携条件](../requirements/17-second-release.md#リポジトリの連携条件) | [AWOP-17-02-C2](./17-phase-2/tickets/AWOP-17-02-C2.md)、[AWOP-17-02-C4](./17-phase-2/tickets/AWOP-17-02-C4.md) |
| [GitHub Appがアクセスを失った場合](../requirements/17-second-release.md#github-appがアクセスを失った場合) | [AWOP-17-02-C4](./17-phase-2/tickets/AWOP-17-02-C4.md)、[AWOP-17-02-C5](./17-phase-2/tickets/AWOP-17-02-C5.md) |
| [PushとドラフトPR作成](../requirements/17-second-release.md#pushとドラフトpr作成) | [AWOP-17-14-C2](./17-phase-2/tickets/AWOP-17-14-C2.md)、[AWOP-17-14-C7](./17-phase-2/tickets/AWOP-17-14-C7.md)、[AWOP-17-24](./17-phase-2/tickets/AWOP-17-24.md) |
| [Git操作の監査とDB保存失敗の通知](../requirements/17-second-release.md#git操作の監査とdb保存失敗の通知) | [AWOP-17-01](./17-phase-2/tickets/AWOP-17-01.md)、[AWOP-17-14-C5](./17-phase-2/tickets/AWOP-17-14-C5.md) |
| [多言語の静的解析](../requirements/17-second-release.md#多言語の静的解析) | [AWOP-17-17](./17-phase-2/tickets/AWOP-17-17.md) |
| [コードグラフの見やすさ](../requirements/17-second-release.md#コードグラフの見やすさ) | [AWOP-17-15-C6](./17-phase-2/tickets/AWOP-17-15-C6.md)、[AWOP-17-15-C7](./17-phase-2/tickets/AWOP-17-15-C7.md)、[AWOP-17-21-C3](./17-phase-2/tickets/AWOP-17-21-C3.md) |
| [構成マップの初回解析をやり直す](../requirements/17-second-release.md#構成マップの初回解析をやり直す) | [AWOP-17-15-C3](./17-phase-2/tickets/AWOP-17-15-C3.md)、[AWOP-17-15-C4](./17-phase-2/tickets/AWOP-17-15-C4.md)、[AWOP-17-15-C5](./17-phase-2/tickets/AWOP-17-15-C5.md) |
| [構成マップの一括再解析](../requirements/17-second-release.md#構成マップの一括再解析) | [AWOP-17-15-C2](./17-phase-2/tickets/AWOP-17-15-C2.md)、[AWOP-17-15-C3](./17-phase-2/tickets/AWOP-17-15-C3.md)、[AWOP-17-15-C5](./17-phase-2/tickets/AWOP-17-15-C5.md) |
| [実装Taskの完了と構成マップの更新](../requirements/17-second-release.md#実装taskの完了と構成マップの更新) | [AWOP-17-14](./17-phase-2/tickets/AWOP-17-14.md)、[AWOP-17-16](./17-phase-2/tickets/AWOP-17-16.md) |
| [マップの更新前に後続Taskの競合を判定する場合](../requirements/17-second-release.md#マップの更新前に後続taskの競合を判定する場合) | [AWOP-17-16-C3](./17-phase-2/tickets/AWOP-17-16-C3.md) |
| [ファイル改名後の構成マップ更新](../requirements/17-second-release.md#ファイル改名後の構成マップ更新) | [AWOP-17-16-C1](./17-phase-2/tickets/AWOP-17-16-C1.md)、[AWOP-17-16-C2](./17-phase-2/tickets/AWOP-17-16-C2.md) |
| [構成マップからファイルを読む](../requirements/17-second-release.md#構成マップからファイルを読む) | [AWOP-17-15-C2](./17-phase-2/tickets/AWOP-17-15-C2.md)、[AWOP-17-15-C6](./17-phase-2/tickets/AWOP-17-15-C6.md)、[AWOP-17-15-C7](./17-phase-2/tickets/AWOP-17-15-C7.md) |
| [GitHubでの閲覧と権限](../requirements/17-second-release.md#githubでの閲覧と権限) | [AWOP-17-15-C6](./17-phase-2/tickets/AWOP-17-15-C6.md)、[AWOP-17-15-C7](./17-phase-2/tickets/AWOP-17-15-C7.md) |
| [StagingのBasic認証](../requirements/17-second-release.md#stagingのbasic認証) | [AWOP-17-22-C3](./17-phase-2/tickets/AWOP-17-22-C3.md)、[AWOP-17-22-C4](./17-phase-2/tickets/AWOP-17-22-C4.md) |
| [配布物の検証とログアウト](../requirements/17-second-release.md#配布物の検証とログアウト) | [AWOP-17-02-C3](./17-phase-2/tickets/AWOP-17-02-C3.md)、[AWOP-17-07-C1](./17-phase-2/tickets/AWOP-17-07-C1.md)、[AWOP-17-08-C2](./17-phase-2/tickets/AWOP-17-08-C2.md)、[AWOP-17-22-C2](./17-phase-2/tickets/AWOP-17-22-C2.md)、[AWOP-17-25-C6](./17-phase-2/tickets/AWOP-17-25-C6.md)、[AWOP-17-07-C4](./17-phase-2/tickets/AWOP-17-07-C4.md) |
| [S3への定期バックアップ](../requirements/17-second-release.md#s3への定期バックアップ) | [AWOP-17-20](./17-phase-2/tickets/AWOP-17-20.md) |
| [削除したProjectの復元防止](../requirements/17-second-release.md#削除したprojectの復元防止) | [AWOP-17-03](./17-phase-2/tickets/AWOP-17-03.md)、[AWOP-17-19-C4](./17-phase-2/tickets/AWOP-17-19-C4.md)、[AWOP-17-20-C5](./17-phase-2/tickets/AWOP-17-20-C5.md) |
| [公開前のS3復元試験](../requirements/17-second-release.md#公開前のs3復元試験) | [AWOP-17-25-C5](./17-phase-2/tickets/AWOP-17-25-C5.md) |
| [システム全体の負荷対策](../requirements/17-second-release.md#システム全体の負荷対策) | [AWOP-17-21](./17-phase-2/tickets/AWOP-17-21.md) |
