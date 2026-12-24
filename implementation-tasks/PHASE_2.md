# 第2フェーズのチケット

[全体の規約](./README.md) ｜ [第2リリースの要件](../requirements/17-second-release.md) ｜ [着手順](./EXECUTION_ORDER.md) ｜ [第1フェーズへ](./phase-1/PHASE_1.md)

[要件書の節から探す](./TRACEABILITY.md#第2リリース要件書から探す) ｜ [受け入れシナリオとチケットの対応](./TRACEABILITY.md) ｜ [基本設計](../basic-design/README.md) ｜ [操作別の詳細設計](../detailed-design/README.md#操作から設計を引く)

第2リリースでは、受領したTaskの修正を続けられること、手戻りから顧客とAWOP本体の開発手順を改善できること、Mac上のLinux devコンテナからRunnerを使えることを扱います。現行の[機能別要件](../requirements/README.md#機能から探す)と[公開条件](../requirements/11-release-plan.md)を使います。

## チケット一覧

親24件の下に子260件があり、[AWOP-17-24](./17-phase-2/tickets/AWOP-17-24.md)は単独で実行します。**実行単位は計261件、見積もりは811人日**です。親の工数は子の合計です。[通常作業246件](./EXECUTION_ORDER.md#実行単位の一覧)に788人日、[実機検証15件](./EXECUTION_ORDER.md#実機検証)に23人日を割り当てました。[R2-W01で実機検証に移した5件](./summaries/2026-12/14/20261214T174904Z-R2-W01-physical-verification-coordinator-attempt-01.md)は各1人日を実装の見積もりから移し、合計は変えていません。[Stagingでのログイン確認](./17-phase-2/tickets/AWOP-17-22-C4.md)の2人日も実機検証に集計します。実装済みの範囲と差分を着手時に確認し、見積もりを見直します。

優先度「高」の3項目に、[未確認の条件の引き継ぎ](./17-phase-2/tickets/AWOP-17-10-C14.md)5件（18人日）、[合格した検査結果の再利用](./17-phase-2/tickets/AWOP-17-14-C33.md)4件（17人日）、[評価の見逃しと誤った差し戻しの測定](./17-phase-2/tickets/AWOP-17-18-C14.md)5件（17人日）を追加しました。計14件、52人日です。[R2-W11](./EXECUTION_ORDER.md#r2-w11)から[R2-W15](./EXECUTION_ORDER.md#r2-w15)で実装と結合試験を行い、公開候補でもAC-26・AC-13・AC-32を確認します。

R2-W14のレビューで、[応答を失った後の再照会](./17-phase-2/tickets/AWOP-17-10-C19.md)と[送信中の再読み込み](./17-phase-2/tickets/AWOP-17-10-C20.md)で重複送信を防ぐ修正を2件（計4人日）追加しました。

R2-W08のレビューで、複数リポジトリの完了判定、増分解析の参照解決、再指示の処理順、通知の既読位置に確認漏れがありました。[修正と回帰試験](./EXECUTION_ORDER.md#r2-w08)の4件（12人日）を上の合計に含めています。その後、[未解決参照の扱い](./17-phase-2/tickets/AWOP-17-16-C8.md)に3人日、[Rustの標準名とローカル定義の区別](./17-phase-2/tickets/AWOP-17-16-C9.md)に2人日を加えました。

初期の490人日に[担当変更の照会契約](./17-phase-2/tickets/AWOP-17-01-C5.md)の1人日、[通常Taskへの実行制限の適用](./17-phase-2/tickets/AWOP-17-08-C10.md)の5人日、[版別のパス保存と構成マップの履歴API](./17-phase-2/tickets/AWOP-17-15-C7.md)の4人日を追加しました。[R2-W02](./EXECUTION_ORDER.md#r2-w02)のレビューを受け、構成マップの保存から履歴表示までに10人日、改善の確認項目とテスト実行の接続に5人日を加えました。再レビューで[移行前の確定版の保護](./17-phase-2/tickets/AWOP-17-16-C6.md)に1人日を追加しました。[Rubyの静的解析](./17-phase-2/tickets/AWOP-17-17-C10.md)に4人日を見込みました。プロジェクト作成時のURL指定について、[共通契約](./17-phase-2/tickets/AWOP-17-02-C7.md)と[作成画面](./17-phase-2/tickets/AWOP-17-02-C8.md)に計5人日を見込みます。[本体提案を管理するAPIの追補](./17-phase-2/tickets/AWOP-17-19-C10.md)に3人日を追加しました。バックアップ通知の[閲覧契約](./17-phase-2/tickets/AWOP-17-20-C8.md)と[画面の確認](./17-phase-2/tickets/AWOP-17-20-C9.md)の変更を各1人日と見込みます。[Runnerごとの実行枠と秘密情報の並列検査](./17-phase-2/tickets/AWOP-17-08-C11.md)に5人日を加えました。

[R2-W03のレビュー](./summaries/2026-12/16/20261216T083207Z-R2-W03-review-coordinator-attempt-01.md)で、[別プロジェクトの待機を含む受領判定](./17-phase-2/tickets/AWOP-17-09-C8.md)に1人日、[検証と評価を通した修正回数の照合](./17-phase-2/tickets/AWOP-17-10-C7.md)に2人日、[バックアップの世代整理の復旧](./17-phase-2/tickets/AWOP-17-20-C10.md)に2人日を追加しました。

[R2-W04のレビュー](./EXECUTION_ORDER.md#r2-w04の確認結果と引き継ぎ)で、添付の保護に3人日、停止した実行の再利用防止と問い合わせの更新に各1人日、新しい実行への履歴の引き継ぎに4人日を追加しました。

AWOP管理者の[共通契約](./17-phase-2/tickets/AWOP-17-19-C12.md)、[登録と復旧](./17-phase-2/tickets/AWOP-17-19-C13.md)、[認可](./17-phase-2/tickets/AWOP-17-19-C14.md)、[管理者設定](./17-phase-2/tickets/AWOP-17-19-C15.md)に計16人日を見込みます。通常用のGitHub認証から独立した管理者専用アカウントの[ログインとセッション](./17-phase-2/tickets/AWOP-17-19-C16.md)に5人日、[同じVPSでのホスト分離と結合試験](./17-phase-2/tickets/AWOP-17-19-C17.md)に3人日を追加します。[本番DNSの準備](./EXECUTION_ORDER.md#管理画面のdnsを準備する時期)は隔離試験後に案内します。

「AWOPの改善」では、新規提案時に[GitHub Issueを作成](./17-phase-2/tickets/AWOP-17-19-C9.md)し、開発側のAIが初回の優先度を判断します。[提案の詳細](../detailed-design/ui/awop-web-redesign.html#grouped)で採否を決め、見送り時は同じIssueを閉じます。開発側はIssueとPRで対応を記録し、連携は専用DBと模擬AI・模擬GitHubで検証します。

R2-W04の再レビューで、[削除台帳を確定する運用コマンドの修正と復旧試験](./17-phase-2/tickets/AWOP-17-03-C8.md)に2人日を追加しました。

[R2-W05のレビュー](./EXECUTION_ORDER.md#r2-w05の確認結果と引き継ぎ)で、[Runnerの再接続と下書きの復元](./17-phase-2/tickets/AWOP-17-04-C10.md)に3人日、[別の相談の承認](./17-phase-2/tickets/AWOP-17-04-C11.md)と[追加変更申請の再送](./17-phase-2/tickets/AWOP-17-11-C7.md)に各2人日を追加しました。

R2-W06では、RunnerがGit操作の直前に確認する[受領者と提出先の照会](./17-phase-2/tickets/AWOP-17-14-C8.md)に2人日、[受領時の保存と照合](./17-phase-2/tickets/AWOP-17-14-C9.md)に5人日を加えました。後者は依存順ではR2-W07に数え、同じ版で結合を確認するために先行します。

R2-W06のレビューを受け、[Git操作の本人確認と完了条件](./17-phase-2/tickets/AWOP-17-14.md)に8件、計27人日を追加しました。サーバーとRunnerの照合、更新前に受領した作業の再開、認証後の自動処理の復旧試験、通常の検証・評価結果を使ったGit操作、停止後の再開時に提出先を引き継ぐ処理を、依存順にR2-W07からR2-W10に計上します。

R2-W10では、同じチケットの[作業場所をリポジトリごとに分ける処理](./17-phase-2/tickets/AWOP-17-14-C26.md)に4人日を追加しました。

レビュー後、再接続時の停止報告を[Runner](./17-phase-2/tickets/AWOP-17-23-C10.md)と[サーバー](./17-phase-2/tickets/AWOP-17-23-C11.md)で照合し直す作業に計5人日、[公開経路の設定と試験](./17-phase-2/tickets/AWOP-17-22-C5.md)に2人日を追加しました。

続いて、[提出先の再検証](./17-phase-2/tickets/AWOP-17-14-C27.md)と[再開時の空き枠の確認](./17-phase-2/tickets/AWOP-17-21-C5.md)を、それぞれの処理を担うWorkflowに分けました。[通信断からの復旧](./17-phase-2/tickets/AWOP-17-23.md)は、停止報告の形式、Runnerでの照合、サーバー側の再試行を分け、専用DBと模擬環境でつなげて確認します。

再試行時に旧命令が最後の送信枠を占有する問題と、別のプロジェクトの復旧が進まない問題に対し、[共通処理の修正](./17-phase-2/tickets/AWOP-17-21-C6.md)に2人日を追加しました。

提出先を変更したときに、実際の差分で審査できるよう、[検証命令と結果の共通API](./17-phase-2/tickets/AWOP-17-14-C28.md)に2人日、[Runnerでの提出先との比較](./17-phase-2/tickets/AWOP-17-14-C29.md)に3人日を追加しました。

[Linux版とMac版で提出先の検証を共通化する作業](./17-phase-2/tickets/AWOP-17-14-C31.md)に2人日を追加しました。
[通常のマージと早送りの完了判定](./17-phase-2/tickets/AWOP-17-14-C32.md)に2人日を追加しました。

CLIの利用許可は、[AWOP-17-14-C10](./17-phase-2/tickets/AWOP-17-14-C10.md)で共通APIを定め、[AWOP-17-14-C9](./17-phase-2/tickets/AWOP-17-14-C9.md)でサーバーによる発行・失効と提出先の確認を行います。[AWOP-17-14-C11](./17-phase-2/tickets/AWOP-17-14-C11.md)のRunnerと[AWOP-17-14-C12](./17-phase-2/tickets/AWOP-17-14-C12.md)のWebも同じ区切りで結合を確認します。

| チケット | 成果 | 実行単位 | 人日 | 主な受け入れシナリオ |
| --- | --- | ---: | ---: | --- |
| [AWOP-17-01](./17-phase-2/tickets/AWOP-17-01.md) | 保存の失敗と結果不明を区別する | 6 | 12 | AC-37 |
| [AWOP-17-02](./17-phase-2/tickets/AWOP-17-02.md) | GitHub Appによる本人確認と非公開リポジトリ連携 | 8 | 25 | AC-10、AC-20、AC-23、AC-31、AC-36 |
| [AWOP-17-03](./17-phase-2/tickets/AWOP-17-03.md) | Projectの削除保留と削除台帳 | 8 | 20 | AC-35 |
| [AWOP-17-04](./17-phase-2/tickets/AWOP-17-04.md) | Markdownから選んだ依頼だけを承認する | 11 | 32 | AC-01、AC-19、AC-24 |
| [AWOP-17-05](./17-phase-2/tickets/AWOP-17-05.md) | 初期計画から調査結果を実装チケットに反映する | 5 | 21 | AC-02、AC-04、AC-05、AC-15、AC-16、AC-19 |
| [AWOP-17-06](./17-phase-2/tickets/AWOP-17-06.md) | 本人のRunnerの登録・改名・置き換え | 6 | 16 | AC-25、AC-30 |
| [AWOP-17-07](./17-phase-2/tickets/AWOP-17-07.md) | Mac版Runnerの通知と手動更新 | 5 | 10 | AC-30、AC-36 |
| [AWOP-17-08](./17-phase-2/tickets/AWOP-17-08.md) | Mac上のLinux devコンテナでRunnerを使う | 11 | 42 | AC-08、AC-21、AC-25、AC-30、AC-36 |
| [AWOP-17-09](./17-phase-2/tickets/AWOP-17-09.md) | 次の候補を並べ、本人が指定したRunnerで受領する | 8 | 25 | AC-03、AC-06、AC-07、AC-15、AC-25、AC-37 |
| [AWOP-17-10](./17-phase-2/tickets/AWOP-17-10.md) | 検証結果を引き継いで同じTaskを修正する | 20 | 56 | AC-02、AC-26 |
| [AWOP-17-11](./17-phase-2/tickets/AWOP-17-11.md) | 範囲追加の承認と契約変更後の再開 | 9 | 35 | AC-04、AC-07、AC-11、AC-22、AC-28 |
| [AWOP-17-12](./17-phase-2/tickets/AWOP-17-12.md) | 受領者への通知と端末間の既読同期 | 5 | 11 | AC-26、AC-28、AC-29 |
| [AWOP-17-13](./17-phase-2/tickets/AWOP-17-13.md) | 両CLIの調査・実装・評価に専門性を適用する | 6 | 18 | AC-19、AC-21、AC-27 |
| [AWOP-17-14](./17-phase-2/tickets/AWOP-17-14.md) | Git操作の本人確認・監査とTask完了 | 42 | 134 | AC-02、AC-08、AC-12、AC-13、AC-14、AC-18、AC-37 |
| [AWOP-17-15](./17-phase-2/tickets/AWOP-17-15.md) | 初回解析の復旧、一括再解析と履歴閲覧 | 11 | 36 | AC-09、AC-10、AC-21、AC-34 |
| [AWOP-17-16](./17-phase-2/tickets/AWOP-17-16.md) | 統合後の増分更新と後続Taskの競合判定 | 10 | 31 | AC-12、AC-14、AC-15 |
| [AWOP-17-17](./17-phase-2/tickets/AWOP-17-17.md) | 13言語の静的解析と未解決参照 | 10 | 41 | AC-34 |
| [AWOP-17-18](./17-phase-2/tickets/AWOP-17-18.md) | 顧客の手戻りを解析し、改善を別Taskで検証する | 18 | 63 | AC-01、AC-19、AC-21、AC-32、AC-35 |
| [AWOP-17-19](./17-phase-2/tickets/AWOP-17-19.md) | 顧客からの報告を受け付け、AWOP本体の改善につなぐ | 21 | 71 | AC-21、AC-33、AC-35 |
| [AWOP-17-20](./17-phase-2/tickets/AWOP-17-20.md) | 本番の定期バックアップと削除済みProjectを除外する復元 | 10 | 27 | AC-17、AC-35 |
| [AWOP-17-21](./17-phase-2/tickets/AWOP-17-21.md) | 解析集中時の公平性と性能の実測 | 6 | 18 | AC-23、AC-38 |
| [AWOP-17-22](./17-phase-2/tickets/AWOP-17-22.md) | Web・Control Planeの配布整合性とStagingの認証 | 6 | 14 | AC-08、AC-13、AC-33、AC-36 |
| [AWOP-17-23](./17-phase-2/tickets/AWOP-17-23.md) | 一般Taskの通信断からの復旧 | 11 | 29 | AC-08、AC-18 |
| [AWOP-17-24](./17-phase-2/tickets/AWOP-17-24.md) | ドラフトPR作成直後の通信断をStagingで確認する | 1 | 2 | AC-13、AC-37 |
| [AWOP-17-25](./17-phase-2/tickets/AWOP-17-25.md) | 第2リリース候補の固定と公開可否の判定 | 7 | 22 | AC-01〜38・20.1 |
| **合計** | 親を重複計上しない | 261 | 811 | |

親を開くと、子ごとの成果、担当先、工数、依存を確認できます。実行する順番は[着手順](./EXECUTION_ORDER.md)から確認します。見積もりは、契約や局所変更を中心に1〜3人日、複数の状態・移行・競合を扱う変更を中心に4〜5人日とした概算です。承認や環境の準備を待つ日数は含めていません。

## 第1フェーズとの区別

進捗は [17-phase-2/tickets/](./17-phase-2/tickets/) の各チケット本文で管理します。第1フェーズのP0・P1の工数や合格記録は引き継ぎません。公開に必要な条件と[提供目標](../requirements/11-release-plan.md#194-提供目標と検証の範囲)を分けて確認します。

同じ番号の受け入れ条件は[要件の版](./13-decisions/TRACEABILITY.md#第2リリースの要件id)を指定して確認します。特にAC-12は、改名などの対応を確定できないときに現行マップを維持し、承認依頼を作らない点が変わりました。

[第1フェーズからの引き継ぎ](./phase-1/PHASE_1.md#第2フェーズへの引き継ぎ)のうち、再承認から再開までの確認は [17-11](./17-phase-2/tickets/AWOP-17-11.md) と [17-23](./17-phase-2/tickets/AWOP-17-23.md)、復旧演習は [17-20](./17-phase-2/tickets/AWOP-17-20.md) と [17-25](./17-phase-2/tickets/AWOP-17-25.md) で扱います。

## 判断が残る項目

[第22章の決定と確認事項](../requirements/13-decisions.md#22-設計と公開の前に確認する事項)を次の作業で扱います。決定した方式と実装後の検証を区別します。

| 判断 | 確認先と期限 | チケット |
| --- | --- | --- |
| コンテナでの制限、登録情報の保護、署名、コマンド名 | 方式と5操作を決定。実装後にARM64環境で確認 | [AWOP-17-08-C1](./17-phase-2/tickets/AWOP-17-08-C1.md) |
| 専門性の適用例と理由の記録 | 6分野と運営用の理由コードを採用。分野ごとに評価で効果を確認 | [AWOP-17-13-C1](./17-phase-2/tickets/AWOP-17-13-C1.md) |
| 改善提案・報告の物理設計と入出力 | DB・API担当が移行前に確認 | [AWOP-17-18-C1](./17-phase-2/tickets/AWOP-17-18-C1.md)、[AWOP-17-19-C1](./17-phase-2/tickets/AWOP-17-19-C1.md) |
| 顧客情報の混入防止 | 実際の混入条件を検証してから製品責任者が追加策を判断 | [AWOP-17-19-C1](./17-phase-2/tickets/AWOP-17-19-C1.md)、[AWOP-17-19-C7](./17-phase-2/tickets/AWOP-17-19-C7.md) |
| 配布担当の境界とCI記録 | 担当の範囲と照合の3時点を決定。配布前に実権限と記録の保護を確認 | [AWOP-17-22-C1](./17-phase-2/tickets/AWOP-17-22-C1.md) |
| 性能の合否値、本番のキュー・同時実行上限 | 検証後に製品・運用責任者が判断。本番開始前にB-09を確認 | [AWOP-17-21-C4](./17-phase-2/tickets/AWOP-17-21-C4.md)、[AWOP-17-25-C6](./17-phase-2/tickets/AWOP-17-25-C6.md) |

専門性の記録のために顧客リポジトリへSummaryを追加しません。存続Projectの復元後の報告保留、運用後の追加ログは未決です。[将来要件](../requirements/14-post-first-release.md)や検討中の方式を必須の実装に含めません。

## 検証記録

各チケットの[実行結果と検証記録](./17-phase-2/README.md#検証記録)を、[受け入れ条件](./TRACEABILITY.md)と[公開条件](./EXECUTION_ORDER.md#統合と公開の判定)に照らして確認します。
